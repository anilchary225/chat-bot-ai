import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import FastAPI

from app import admin, openrouter_usage as usage


class OpenRouterUsageTest(unittest.IsolatedAsyncioTestCase):
    async def test_uses_shared_keys_only_and_filters_credential_metadata(self):
        def respond(request):
            self.assertEqual(str(request.url), f"{usage.OPENROUTER_API}/key")
            auth = request.headers["authorization"]
            if auth == "Bearer fake-primary":
                return httpx.Response(200, json={"data": {
                    "usage": 1.32, "usage_daily": 0, "usage_weekly": 0.12,
                    "usage_monthly": 0.5, "limit": None, "limit_remaining": None,
                    "is_free_tier": True, "label": "fake-private-label",
                    "creator_user_id": "fake-private-user", "rate_limit": {"requests": 999},
                }})
            self.assertEqual(auth, "Bearer fake-backup")
            return httpx.Response(429, text="private upstream error")
        client = httpx.AsyncClient(transport=httpx.MockTransport(respond))
        with patch.multiple(usage.settings, openrouter_api_key="fake-primary", openrouter_api_key_2=" fake-primary ",
                            openrouter_api_key_3="fake-backup", openrouter_base_url=usage.OPENROUTER_API), \
             patch.object(usage.httpx, "AsyncClient", return_value=client):
            data = await usage.openrouter_usage_status()
        primary, backup = data["keys"]
        self.assertEqual(primary["usage_daily"], 0)
        self.assertIsNone(primary["limit_remaining"])
        self.assertTrue(primary["is_free_tier"])
        self.assertNotIn("rate_limit", primary)
        self.assertNotIn("label", primary)
        self.assertNotIn("private", str(data))
        self.assertEqual(backup, {"slot": "Backup 2", "status": "unavailable"})

    async def test_does_not_send_keys_to_custom_provider_urls(self):
        with patch.multiple(usage.settings, openrouter_api_key="fake-key", openrouter_base_url="https://example.invalid"), \
             patch.object(usage.httpx, "AsyncClient") as client:
            self.assertEqual((await usage.openrouter_usage_status())["source"], "custom_endpoint")
            client.assert_not_called()

    async def test_usage_route_requires_admin_and_is_not_cacheable(self):
        app = FastAPI()
        app.include_router(admin.admin_router)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(admin, "openrouter_usage_status", new_callable=AsyncMock) as load:
                unauthenticated = await client.get("/api/admin/openrouter-usage")
                self.assertIn(unauthenticated.status_code, (401, 403))
                load.assert_not_called()
                app.dependency_overrides[admin.admin_user] = lambda: {"email": "admin@example.invalid"}
                load.return_value = {"source": "unconfigured", "keys": []}
                authenticated = await client.get("/api/admin/openrouter-usage")
                self.assertEqual(authenticated.status_code, 200)
                self.assertEqual(authenticated.headers["cache-control"], "private, no-store")

    async def test_aws_model_is_reported_even_when_billing_is_unavailable(self):
        with patch.multiple(admin.settings, resume_bedrock_model_id="global.amazon.ergo-1.0",
                            bedrock_model_id="", aws_region="ap-southeast-2"), \
             patch.object(admin, "free_tier_status", new_callable=AsyncMock, return_value={"source": "unavailable"}):
            result = await admin.aws_free_tier(user={})
        self.assertEqual(result["source"], "unavailable")
        self.assertEqual(result["models"], [{
            "id": "global.amazon.ergo-1.0", "name": "Amazon Ergo 1.0",
            "used_for": "Résumé generation", "region": "ap-southeast-2",
        }])
