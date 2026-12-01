import unittest
from collections import Counter
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

from app import site_metrics


class MemoryEvents:
    def __init__(self):
        self.entries = {}

    async def update_one(self, query, update, *, upsert):
        assert upsert and list(update) == ["$setOnInsert"]
        self.entries.setdefault(query["_id"], update["$setOnInsert"])

    async def count_documents(self, query):
        return sum(event["metric"] == query["metric"] for event in self.entries.values())

    async def aggregate(self, pipeline):
        filters = pipeline[0]["$match"]
        counts = Counter(
            (event["day"], event["metric"]) for event in self.entries.values()
            if event["day"] in filters["day"]["$in"] and event["metric"] in filters["metric"]["$in"]
        )

        async def rows():
            for (day, metric), count in counts.items():
                yield {"_id": {"day": day, "metric": metric}, "count": count}

        return rows()


class SiteMetricsTests(unittest.IsolatedAsyncioTestCase):
    async def test_counts_each_session_and_generation_once(self):
        database = SimpleNamespace(site_events=MemoryEvents())
        with patch.object(site_metrics, "get_db", return_value=database):
            self.assertEqual(await site_metrics.site_totals(), {"site_visits": 0, "resumes_generated": 0})
            event_id = uuid4()
            for _ in range(2):
                await site_metrics.record_event("site_visits", event_id)
                await site_metrics.record_generated_resume(event_id)
            await site_metrics.record_generated_resume(None)
            totals = {"site_visits": 1, "resumes_generated": 2}
            self.assertEqual(await site_metrics.site_totals(), totals)
            day = next(iter(database.site_events.entries.values()))["day"]
            self.assertEqual(await site_metrics.daily_site_totals(["2000-01-01", day]), {
                "2000-01-01": {"site_visits": 0, "resumes_generated": 0}, day: totals,
            })
            self.assertTrue(all(set(event) == {"metric", "day"} for event in database.site_events.entries.values()))

    async def test_recording_error_does_not_fail_resume_generation(self):
        with patch.object(site_metrics, "get_db", side_effect=RuntimeError("Not connected")):
            with self.assertLogs(site_metrics.logger, level="WARNING"):
                await site_metrics.record_generated_resume(None)
