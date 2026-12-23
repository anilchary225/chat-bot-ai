"""Backend completions with optional Bedrock and OpenRouter key failover."""
import asyncio
import hashlib
import json
import logging
import time
from contextlib import aclosing
from contextvars import ContextVar
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

import httpx
from . import bedrock
from .config import settings

logger = logging.getLogger("uvicorn.error.zenoxi.openrouter")
# No raw keys in cooldown state or logs.
_cooldowns: dict[str, tuple[float, int]] = {}
_RETRYABLE = {401, 402, 403, 404, 408, 429}


# Request-local settings keep concurrent users and streaming responses isolated.
custom_model = ContextVar("custom_model", default=None)
PROVIDER_BASES = {
    "openrouter": "https://openrouter.ai/api/v1",
    "openai": "https://api.openai.com/v1",
    "gemini": "https://generativelanguage.googleapis.com/v1beta/openai",
    "anthropic": "https://api.anthropic.com/v1",
}


def completion_target(api_key):
    custom = custom_model.get()
    if custom:
        provider, model, key = custom
        return PROVIDER_BASES[provider] + "/chat/completions", model, key
    return settings.openrouter_base_url.rstrip("/") + "/chat/completions", settings.openrouter_model, api_key


def _fingerprint(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


def _error(status: int, data: dict | None = None) -> httpx.HTTPStatusError:
    request = httpx.Request("POST", f"{settings.openrouter_base_url.rstrip('/')}/chat/completions")
    response = httpx.Response(status, json=data or {"error": {"code": status}}, request=request)
    return httpx.HTTPStatusError(f"OpenRouter request failed (HTTP {status})", request=request, response=response)


def _available_keys(api_key: str | None) -> list[str]:
    # Private agent keys stay isolated from the shared platform key pool.
    configured = [api_key] if api_key else [settings.openrouter_api_key, settings.openrouter_api_key_2,
                                          settings.openrouter_api_key_3]
    keys = list(dict.fromkeys(k.strip() for k in configured if k and k.strip()))
    available, blocked = [], []
    for key in keys:
        fingerprint = _fingerprint(key)
        cooldown = _cooldowns.get(fingerprint)
        if cooldown and cooldown[0] > time.time():
            blocked.append(cooldown[1])
        else:
            _cooldowns.pop(fingerprint, None)
            available.append(key)
    if not available:
        raise _error(429 if 429 in blocked else blocked[-1] if blocked else 401)
    return available


def _retryable(exc: Exception) -> bool:
    return isinstance(exc, httpx.RequestError) or (
        isinstance(exc, httpx.HTTPStatusError)
        and (exc.response.status_code in _RETRYABLE or exc.response.status_code >= 500)
    )


def _cool_down(key: str, exc: Exception):
    status = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else 503
    # 5xx errors are usually short upstream hiccups. Keep the cooldown brief so
    # a bounded request retry can recover instead of making every configured key
    # appear unavailable for the whole resume retry window.
    wait = 60 if status in (402, 429) else 300 if status in (401, 403) else 2 if status >= 500 else 15
    if isinstance(exc, httpx.HTTPStatusError):
        response = exc.response
        try:
            try:
                error = response.json().get("error") or {}
            except (ValueError, AttributeError):
                error = {}
            metadata = error.get("metadata") or {}
            headers = {k.lower(): v for k, v in {**dict(response.headers), **metadata.get("headers", {})}.items()}
            retry = headers.get("retry-after")
            if retry:
                try:
                    wait = float(retry)
                except ValueError:
                    wait = parsedate_to_datetime(retry).timestamp() - time.time()
            reset = headers.get("x-ratelimit-reset")
            if status == 429 and reset:
                stamp = float(reset)
                wait = (stamp / 1000 if stamp > 1e11 else stamp) - time.time()
            elif status == 429 and (metadata.get("limit_source") == "openrouter_free_tier_daily"
                                   or "free-models-per-day" in str(error.get("message", ""))):
                tomorrow = (datetime.now(timezone.utc) + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
                wait = tomorrow.timestamp() - time.time()
        except (ValueError, TypeError, AttributeError, OverflowError):
            pass
    _cooldowns[_fingerprint(key)] = (time.time() + max(1, min(wait, 86400)), status)
    logger.warning("OpenRouter key unavailable (HTTP %s); trying the next configured key", status)


def _check_data(data: dict):
    error = data.get("error")
    if error:
        try:
            status = int(error.get("code", 502))
        except (AttributeError, TypeError, ValueError):
            status = 502
        raise _error(status if 400 <= status <= 599 else 502, data)
    for choice in data.get("choices") or []:
        if choice.get("finish_reason") == "error":
            raise _error(502)


def _headers(key: str) -> dict:
    return {"Authorization": f"Bearer {key}", "Content-Type": "application/json",
            "HTTP-Referer": "https://zenoxi.vercel.app", "X-Title": "Zenoxi"}


def _parse(raw: str) -> dict:
    try:
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("Expected an object")
        return data
    except ValueError:
        raise _error(502) from None


async def _stream_chat(messages: list[dict], api_key: str | None = None, max_tokens: int | None = None, temperature: float = 0.7):
    url, model, api_key = completion_target(api_key)
    payload = {"model": model, "messages": messages, "stream": True, "temperature": temperature,
               **({"max_tokens": max_tokens} if max_tokens else {})}
    timeout = httpx.Timeout(connect=5.0, read=25.0, write=10.0, pool=5.0)
    last_error = None
    for key in _available_keys(api_key):
        sent = False
        started = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream("POST", url, json=payload, headers=_headers(key)) as response:
                    if response.is_error:
                        await response.aread()  # Keep quota reset metadata available.
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line or not line.startswith("data:"):
                            continue
                        raw = line[5:].strip()
                        if raw == "[DONE]":
                            break
                        data = _parse(raw)
                        _check_data(data)
                        choices = data.get("choices") or []
                        token = (choices[0].get("delta") or {}).get("content") if choices else None
                        if token:
                            sent = True
                            yield token
            if not sent:
                raise _error(502)
            logger.info("Model answered provider=openrouter mode=stream duration_ms=%d",
                        int((time.monotonic() - started) * 1000))
            return
        except (httpx.HTTPStatusError, httpx.RequestError) as exc:
            if not _retryable(exc):
                raise
            _cool_down(key, exc)
            # Switching after output begins would splice two different replies together.
            if sent:
                raise
            last_error = exc
    raise last_error


async def _complete_chat(messages: list[dict], temperature: float = 0.3, max_tokens: int = 4000,
                        api_key: str | None = None) -> str:
    url, model, api_key = completion_target(api_key)
    payload = {"model": model, "messages": messages,
               "temperature": temperature, "max_tokens": max_tokens}
    timeout = httpx.Timeout(connect=5.0, read=25.0, write=10.0, pool=5.0)
    last_error = None
    for key in _available_keys(api_key):
        started = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(url, json=payload, headers=_headers(key))
                response.raise_for_status()
                data = _parse(response.text)
                _check_data(data)
                answer = ((data.get("choices") or [{}])[0].get("message") or {}).get("content") or ""
                if not answer.strip():
                    raise _error(502)
                logger.info("Model answered provider=openrouter mode=complete duration_ms=%d",
                            int((time.monotonic() - started) * 1000))
                return answer
        except (httpx.HTTPStatusError, httpx.RequestError) as exc:
            if not _retryable(exc):
                raise
            _cool_down(key, exc)
            last_error = exc
    raise last_error


def _output_budget(messages: list[dict], requested: int | None) -> int:
    if sum(len(str(message.get("content", ""))) for message in messages) > settings.llm_max_input_chars:
        raise _error(413)
    return min(requested or settings.llm_max_output_tokens, settings.llm_max_output_tokens)


async def stream_chat(messages: list[dict], api_key: str | None = None, max_tokens: int | None = None, temperature: float = 0.7):
    budget = _output_budget(messages, max_tokens)
    deadline = time.monotonic() + 85
    if settings.bedrock_model_id and not api_key and not custom_model.get():
        started = time.monotonic()
        sent = False
        try:
            payload = bedrock.request(settings.bedrock_model_id, messages, temperature, budget)
            async with aclosing(bedrock.stream(settings.aws_region, payload)) as source:
                # Reserve time for OpenRouter if Bedrock cannot start the reply.
                async with asyncio.timeout(15):
                    first_token = await anext(source)
                sent = True
                yield first_token
                while True:
                    async with asyncio.timeout(deadline - time.monotonic()):
                        token = await anext(source, None)
                    if token is None:
                        break
                    yield token
            logger.info("Model answered provider=bedrock mode=stream duration_ms=%d",
                        int((time.monotonic() - started) * 1000))
            return
        except Exception as exc:
            logger.warning("Bedrock stream failed error_type=%s output_started=%s", type(exc).__name__, sent)
            if sent:
                raise RuntimeError("Bedrock stream interrupted") from None
    stream = _stream_chat(messages, api_key=api_key, max_tokens=budget, temperature=temperature)
    try:
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise _error(504)
            try:
                async with asyncio.timeout(remaining):
                    token = await anext(stream)
            except StopAsyncIteration:
                return
            except TimeoutError:
                raise _error(504) from None
            yield token
    finally:
        await stream.aclose()


async def complete_chat(messages: list[dict], temperature: float = 0.3, max_tokens: int = 4000,
                        api_key: str | None = None) -> str:
    budget = _output_budget(messages, max_tokens)
    try:
        async with asyncio.timeout(40):
            if settings.bedrock_model_id and not api_key and not custom_model.get():
                started = time.monotonic()
                try:
                    payload = bedrock.request(settings.bedrock_model_id, messages, temperature, budget)
                    async with asyncio.timeout(15):
                        answer = await asyncio.to_thread(bedrock.complete, settings.aws_region, payload)
                    if not answer.strip():
                        raise RuntimeError("Empty Bedrock response")
                    logger.info("Model answered provider=bedrock mode=complete duration_ms=%d",
                                int((time.monotonic() - started) * 1000))
                    return answer
                except Exception as exc:
                    logger.warning("Bedrock completion failed error_type=%s", type(exc).__name__)
            return await _complete_chat(messages, temperature, budget, api_key)
    except TimeoutError:
        raise _error(504) from None
