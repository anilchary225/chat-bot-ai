import asyncio
import io
import json
import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException, UploadFile
from app import main, resume

DRAFT = {
    "name": "Example Candidate",
    "summary": "Entry-level Python developer who built an expense tracker.",
    "skills": [{"group": "Languages", "items": ["Python", "SQL"]}],
    "projects": [{"name": "Expense Tracker", "tech": "Python, SQL",
                  "bullets": ["Built a Python application to track expenses.",
                              "Stored expense records in a SQL database."]}],
}
SOURCE = resume.resume_to_text(resume.clean_resume(DRAFT, "fresher"))

async def general(**kwargs):
    return await main.resume_tailor_general(**{
        "template": "classic", "file": None, "resume_text": SOURCE,
        "candidate_type": "fresher", "generation_id": None,
        "target_role": "Python Developer", "project_name": "",
        "project_notes": "", "project_live_url": "", "user": {}, **kwargs,
    })

class GeneralResumeTests(unittest.IsolatedAsyncioTestCase):
    async def test_uploaded_and_pasted_no_jd_complete_by_section(self):
        for uploaded in (False, True):
            with self.subTest(uploaded=uploaded):
                file = UploadFile(filename="sample.txt", file=io.BytesIO(SOURCE.encode())) if uploaded else None
                with patch.object(main, "complete_resume", AsyncMock(return_value=json.dumps(DRAFT))) as ai, \
                     patch.object(main, "record_generated_resume", AsyncMock()):
                    result = await general(file=file, resume_text=None if uploaded else SOURCE)
                self.assertEqual(ai.await_count, 4)
                self.assertIn("Target role: Python Developer", ai.call_args.args[0][-2]["content"])
                self.assertEqual(result["mode"], "general")
                self.assertIn("Expense Tracker", result["text"])
                self.assertNotIn("after", result)
                self.assertGreaterEqual(result["layout"]["pages"], 1)

    async def test_slow_provider_returns_actionable_timeout(self):
        async def slow(*args, **kwargs):
            await asyncio.sleep(1)

        with patch.object(main, "GENERAL_TAILOR_TIMEOUT", .01), \
             patch.object(main, "complete_resume", AsyncMock(side_effect=slow)), \
             patch.object(main, "record_generated_resume", AsyncMock()) as metric:
            with self.assertRaises(HTTPException) as caught:
                await general()
        self.assertEqual(caught.exception.status_code, 504)
        self.assertIn("retry the draft", caught.exception.detail)
        metric.assert_not_awaited()

    async def test_stream_reports_real_sections_and_limits_concurrency(self):
        active = peak = 0
        async def complete(*args, **kwargs):
            nonlocal active, peak
            active += 1
            peak = max(peak, active)
            try:
                await asyncio.sleep(.01)
                return json.dumps(DRAFT)
            finally:
                active -= 1
        with patch.object(main, "complete_resume", AsyncMock(side_effect=complete)), \
             patch.object(main, "record_generated_resume", AsyncMock()):
            response = await general(stream=True)
            events = [json.loads(line) async for line in response.body_iterator]
        self.assertEqual(peak, 2)
        completed = {event.get("step") for event in events if event.get("status") == "done"}
        self.assertEqual(completed, {"parse", "summary", "experience", "projects", "skills", "check", "pdf"})
        self.assertEqual(events[-1]["result"]["mode"], "general")

    async def test_stream_timeout_is_terminal_error(self):
        async def slow(*args, **kwargs):
            await asyncio.sleep(1)
        with patch.object(main, "GENERAL_TAILOR_TIMEOUT", .01), \
             patch.object(main, "complete_resume", AsyncMock(side_effect=slow)):
            response = await general(stream=True)
            events = [json.loads(line) async for line in response.body_iterator]
        self.assertIn("retry the draft", events[-1]["error"])
        self.assertNotIn("result", events[-1])
