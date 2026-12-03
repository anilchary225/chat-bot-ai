"""Read-only usage metadata for Zenoxi's configured OpenRouter keys."""
import asyncio
import math
from datetime import datetime, timezone

import httpx

from .config import settings

OPENROUTER_API = "https://openrouter.ai/api/v1"
MONEY_FIELDS = ("usage", "usage_daily", "usage_weekly", "usage_monthly", "limit", "limit_remaining")


def configured_openrouter_keys() -> list[tuple[str, str]]:
    slots = (
        ("Primary", settings.openrouter_api_key),
        ("Backup 1", settings.openrouter_api_key_2),
        ("Backup 2", settings.openrouter_api_key_3),
    )
    labels = {}
    for label, key in slots:
        key = (key or "").strip()
        if key:
            labels.setdefault(key, label)
    return [(label, key) for key, label in labels.items()]


def _money(value):
    if isinstance(value, (float, int)) and not isinstance(value, bool) and math.isfinite(value):
        return value
    return None


async def _usage(client: httpx.AsyncClient, label: str, key: str) -> dict:
    try:
        response = await client.get(f"{OPENROUTER_API}/key", headers={"Authorization": f"Bearer {key}"})
        response.raise_for_status()
        data = response.json()["data"]
        if not isinstance(data, dict) or "usage" not in data:
            raise ValueError("Unexpected OpenRouter metadata")
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        # Don't pass back the upstream body, labels, IDs, or credentials.
        return {"slot": label, "status": "unavailable"}
    reset = data.get("limit_reset")
    return {
        "slot": label,
        "status": "ok",
        **{field: _money(data.get(field)) for field in MONEY_FIELDS},
        "limit_reset": reset if reset in ("daily", "weekly", "monthly") else None,
        "is_free_tier": data["is_free_tier"] if isinstance(data.get("is_free_tier"), bool) else None,
    }


async def openrouter_usage_status() -> dict:
    base = {"model": settings.openrouter_model, "keys": []}
    keys = configured_openrouter_keys()
    if not keys:
        return {**base, "source": "unconfigured"}
    if settings.openrouter_base_url.rstrip("/") != OPENROUTER_API:
        return {**base, "source": "custom_endpoint"}
    async with httpx.AsyncClient(timeout=httpx.Timeout(6, connect=3), follow_redirects=False) as client:
        rows = await asyncio.gather(*(_usage(client, label, key) for label, key in keys))
    return {**base, "source": "openrouter", "keys": rows, "checked_at": datetime.now(timezone.utc)}
