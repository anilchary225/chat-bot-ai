"""Verify client identity at the API boundary and share limits across hosts."""
import hashlib
import hmac
import ipaddress
import os
import re
import time

from starlette.requests import Request
from starlette.responses import JSONResponse

from .config import settings
from .rate_limits import hit_limit

MODEL_ROUTE = re.compile(
    r"/api/(?:chats/[^/]+/(?:messages|compare)|resume/(?:project-coach|cover-letter|tailor(?:-general)?|builder/(?:import|relevance|suggest-summary|project-optimize))|"
    r"agents/[^/]+/(?:interview|profile/generate|test)|public/agents/[^/]+/chat)/?"
)
DIRECT_UPLOAD_ROUTE = re.compile(
    r"/api/(?:chats/[0-9a-f]{24}/documents|agents/[0-9a-f]{24}/sources/file|resume/(?:analyze|roles|tailor-general|builder/import))/?"
)


def signed_client_ip(request: Request) -> str | None:
    secret = settings.api_proxy_secret
    ip = request.headers.get("x-zenoxi-client-ip", "")
    timestamp = request.headers.get("x-zenoxi-proxy-time", "")
    signature = request.headers.get("x-zenoxi-proxy-signature", "")
    if not secret or not re.fullmatch(r"[0-9]{1,12}", timestamp):
        return None
    if abs(time.time() - int(timestamp)) > 120 or not re.fullmatch(r"[0-9a-f]{64}", signature):
        return None
    try:
        address = ipaddress.ip_address(ip)
    except ValueError:
        return None
    payload = "\n".join((timestamp, ip, request.method, request.url.path)).encode()
    expected = hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
    if hmac.compare_digest(expected, signature):
        if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
            return str(address.ipv4_mapped)
        return str(address)
    return None


def client_ip(request: Request) -> str:
    verified = signed_client_ip(request)
    if verified:
        return verified
    # Render's public Cloudflare ingress overwrites this header, including for legacy widget embeds.
    if os.environ.get("RENDER") == "true":
        try:
            return str(ipaddress.ip_address(request.headers.get("cf-connecting-ip", "")))
        except ValueError:
            pass
    return request.client.host if request.client else "unknown"


def direct_upload_ip(request: Request) -> str | None:
    if (
        not settings.allow_direct_uploads
        or request.client is None
        or request.client.host != "127.0.0.1"
        or request.method != "POST"
        or not DIRECT_UPLOAD_ROUTE.fullmatch(request.url.path)
        or not request.headers.get("content-type", "").lower().startswith("multipart/form-data;")
        or not request.headers.get("authorization", "").lower().startswith("bearer ")
    ):
        return None
    try:
        # Nginx replaces this header with the address of its client.
        return str(ipaddress.ip_address(request.headers.get("x-real-ip", "")))
    except ValueError:
        return None


class ApiLimits:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        request = Request(scope)
        path = scope.get("path", "")
        if path.startswith("/api/") and path.rstrip("/") != "/api/health" and request.method != "OPTIONS":
            verified_ip = signed_client_ip(request) or direct_upload_ip(request)
            if settings.require_signed_api_proxy and not verified_ip:
                response = JSONResponse({"detail": "API proxy authentication required."}, status_code=403)
                return await response(scope, receive, send)
            if request.method == "POST" and MODEL_ROUTE.fullmatch(path):
                ip = verified_ip or client_ip(request)
                window = 60
                if await hit_limit(f"model:{ip}", settings.llm_requests_per_minute, window):
                    retry = window - int(time.time()) % window
                    response = JSONResponse(
                        {"detail": "Too many AI requests. Please try again shortly."},
                        status_code=429, headers={"Retry-After": str(retry)},
                    )
                    return await response(scope, receive, send)
        if request.method == "POST" and MODEL_ROUTE.fullmatch(path) and path.startswith(("/api/chats/", "/api/resume/")):
            from .openrouter import custom_model, PROVIDER_BASES
            key = request.headers.get("x-api-key", "").strip()
            provider = request.headers.get("x-provider", "openrouter").strip().lower()
            model = request.headers.get("x-model", "").strip()
            base = request.headers.get("x-base-url", "").rstrip("/")
            if key:
                if not model and provider == "openrouter":
                    model = settings.openrouter_model
                if (provider not in PROVIDER_BASES or (base and base != PROVIDER_BASES[provider])
                        or not model or len(model) > 160 or len(key) > 1024):
                    return await JSONResponse({"detail": "Check your API provider and model."}, status_code=422)(scope, receive, send)
                marker = custom_model.set((provider, model, key))
                try:
                    return await self.app(scope, receive, send)
                finally:
                    custom_model.reset(marker)
        return await self.app(scope, receive, send)
