"""Shared fixed-window counters for API and website agents."""
from datetime import datetime, timedelta, timezone

from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from .db import get_db


async def hit_limit(key: str, limit: int, window: int) -> bool:
    now = datetime.now(timezone.utc)
    bucket = int(now.timestamp() // window)
    lookup = {"_id": f"{key}:{bucket}"}
    change = {"$inc": {"count": 1}, "$setOnInsert": {"expires_at": now + timedelta(seconds=window * 2)}}
    counters = get_db().agent_rate
    try:
        counter = await counters.find_one_and_update(lookup, change, upsert=True, return_document=ReturnDocument.AFTER)
    except DuplicateKeyError:
        counter = await counters.find_one_and_update(lookup, change, return_document=ReturnDocument.AFTER)
    return counter["count"] > limit
