"""Admin-only AWS Free plan reporting."""
import asyncio
import logging
from contextlib import closing
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from .config import settings
from .db import get_db

logger = logging.getLogger("zenoxi.aws_free_tier")
CACHE_KEY = "aws-free-plan"
CACHE_TTL = timedelta(minutes=5)


def utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def read_plan() -> dict:
    import boto3
    from botocore.config import Config

    with closing(boto3.client(
        "freetier",
        region_name="us-east-1",
        config=Config(connect_timeout=3, read_timeout=5, retries={"total_max_attempts": 1}),
    )) as client:
        plan = client.get_account_plan_state()
    credits = plan.get("accountPlanRemainingCredits") or {}
    return {
        "remaining": credits.get("amount"),
        "currency": credits.get("unit") or "USD",
        "expires_at": utc(plan.get("accountPlanExpirationDate")),
        "plan_type": plan.get("accountPlanType"),
        "plan_status": plan.get("accountPlanStatus"),
        "checked_at": datetime.now(timezone.utc),
    }


def summarize(snapshot: dict, source: str) -> dict:
    remaining = snapshot.get("remaining")
    expires = utc(snapshot.get("expires_at"))
    checked = utc(snapshot.get("checked_at"))
    total = settings.aws_free_tier_total_credits_usd
    used = None
    if total is not None and remaining is not None and snapshot["currency"] == "USD":
        balance = Decimal(str(remaining))
        if balance <= total:
            used = float(total - balance)
    return {
        "source": source,
        "remaining": remaining,
        "estimated_used": used,
        "currency": snapshot["currency"],
        "expires_at": expires,
        "plan_type": snapshot.get("plan_type"),
        "plan_status": snapshot.get("plan_status"),
        "checked_at": checked,
        "stale": source == "aws" and (checked is None or datetime.now(timezone.utc) - checked >= CACHE_TTL),
    }


async def free_tier_status() -> dict:
    collection = get_db().system_status
    snapshot = await collection.find_one({"_id": CACHE_KEY})
    if settings.aws_free_tier_live:
        checked = utc(snapshot["checked_at"]) if snapshot else None
        if checked is None or datetime.now(timezone.utc) - checked >= CACHE_TTL:
            try:
                latest = await asyncio.wait_for(asyncio.to_thread(read_plan), timeout=12)
                await collection.update_one({"_id": CACHE_KEY}, {"$set": latest}, upsert=True)
                snapshot = latest
            except Exception as exc:
                logger.warning("AWS Free plan lookup failed error_type=%s", type(exc).__name__)
    if snapshot:
        return summarize(snapshot, "aws")
    if settings.aws_free_tier_end_at is not None or settings.aws_free_tier_snapshot_remaining_usd is not None:
        return summarize({
            "remaining": settings.aws_free_tier_snapshot_remaining_usd,
            "currency": "USD",
            "expires_at": settings.aws_free_tier_end_at,
            "plan_type": "FREE",
        }, "manual")
    return {"source": "unavailable" if settings.aws_free_tier_live else "unconfigured"}
