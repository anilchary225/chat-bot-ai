"""Anonymous counts for Zenoxi's landing page and admin overview."""
import asyncio
import logging
from datetime import datetime, timezone
from typing import Literal
from uuid import UUID, uuid4

from pymongo.errors import DuplicateKeyError, PyMongoError

from .db import get_db

Metric = Literal["site_visits", "resumes_generated"]
METRICS: tuple[Metric, ...] = ("site_visits", "resumes_generated")
logger = logging.getLogger("zenoxi.site_metrics")


async def record_event(metric: Metric, event_id: UUID) -> None:
    day = datetime.now(timezone.utc).date().isoformat()
    try:
        await get_db().site_events.update_one(
            {"_id": f"{metric}:{event_id}"},
            {"$setOnInsert": {"metric": metric, "day": day}},
            upsert=True,
        )
    except DuplicateKeyError:
        # The same browser session or generation arrived concurrently on another host.
        pass


async def record_generated_resume(event_id: UUID | None) -> None:
    try:
        async with asyncio.timeout(1):
            await record_event("resumes_generated", event_id or uuid4())
    except (PyMongoError, RuntimeError, TimeoutError) as exc:
        logger.warning("Could not record generated resume (%s)", type(exc).__name__)


async def site_totals() -> dict[str, int]:
    events = get_db().site_events
    totals = await asyncio.gather(*(events.count_documents({"metric": metric}) for metric in METRICS))
    return dict(zip(METRICS, totals))


async def daily_site_totals(days: list[str]) -> dict[str, dict[str, int]]:
    daily = {day: dict.fromkeys(METRICS, 0) for day in days}
    pipeline = [
        {"$match": {"metric": {"$in": list(METRICS)}, "day": {"$in": days}}},
        {"$group": {"_id": {"day": "$day", "metric": "$metric"}, "count": {"$sum": 1}}},
    ]
    async for row in await get_db().site_events.aggregate(pipeline):
        daily[row["_id"]["day"]][row["_id"]["metric"]] = row["count"]
    return daily
