import unittest
from unittest.mock import patch
from fastapi import HTTPException

from app.main import BuilderSummaryRequest, suggest_builder_summary


class BuilderSummaryTests(unittest.IsolatedAsyncioTestCase):
    async def test_suggests_evidence_matched_role_and_summary_without_a_job_posting(self):
        payload = BuilderSummaryRequest(resume={
            "name": "Example Candidate",
            "candidate_type": "fresher",
            "education": [{"degree": "B.Tech in Computer Science", "school": "Example College"}],
            "skills": [{"group": "Technical", "items": ["React", "FastAPI", "MySQL"]}],
            "projects": [{"name": "Course Portal", "tech": "React, FastAPI, MySQL",
                           "bullets": ["Built a React course portal backed by a FastAPI service and MySQL database."]}],
        })

        with patch("app.main.builder_guidance", return_value={"summary": "Entry-level Full Stack Developer. Built a React course portal."}):
            result = await suggest_builder_summary(payload, {})

        self.assertEqual(result["target_role"], "Full Stack Developer")
        self.assertEqual(result["roles"][0]["title"], "Full Stack Developer")
        self.assertIn("Entry-level Full Stack Developer", result["summary"])
        self.assertIn("Built a React course portal", result["summary"])
        self.assertNotIn("B.Tech", result["summary"])

    async def test_keeps_a_user_entered_role_and_handles_resume_built_without_upload(self):
        payload = BuilderSummaryRequest(
            target_role="Python Developer",
            resume={"name": "Example Candidate", "candidate_type": "fresher",
                     "projects": [{"name": "CSV Cleaner", "tech": "Python",
                                   "bullets": ["Built a Python script to validate and clean CSV files."]}]},
        )

        with patch("app.main.builder_guidance", return_value={"summary": "Entry-level Python Developer who built a Python script to validate and clean CSV files."}):
            result = await suggest_builder_summary(payload, {})

        self.assertEqual(result["target_role"], "Python Developer")
        self.assertIn("Entry-level Python Developer", result["summary"])
        self.assertIn("built a Python script to validate and clean CSV files", result["summary"])

    async def test_drafts_a_general_summary_when_resume_does_not_support_a_role_suggestion(self):
        payload = BuilderSummaryRequest(resume={
            "name": "Example Candidate", "candidate_type": "fresher",
            "projects": [{"name": "CSV Cleaner", "tech": "Python",
                           "bullets": ["Built a Python script to clean CSV files."]}],
        })

        with patch("app.main.builder_guidance", return_value={"summary": "Early-career candidate who built CSV Cleaner."}):
            result = await suggest_builder_summary(payload, {})

        self.assertEqual(result["roles"], [])
        self.assertEqual(result["target_role"], "")
        self.assertTrue(result["summary"].startswith("Early-career candidate"))
        self.assertIn("CSV Cleaner", result["summary"])

    async def test_bedrock_copy_preserved_and_claim_flagged(self):
        from unittest.mock import patch
        from app import main
        from pypdf import PdfReader
        import io

        request = BuilderSummaryRequest(
            target_role="Python Developer", refine_work=True,
            job_description="Python Developer with SQL skills for data processing.",
            resume={"name": "Example", "projects": [
                {"name": "Portfolio", "tech": "HTML", "bullets": ["Built a portfolio."]},
                {"name": "Budget Tracker", "tech": "Python, SQL", "bullets": [
                    "I used Python to build an expense tracker. I created SQL queries to summarize monthly spending."
                ]},
            ]},
        )
        with patch.object(main.settings, "resume_bedrock_model_id", "test-model"), patch(
            "app.resume_inference._invoke_ergo", return_value=(
                '{"summary":"Built a tracker for monthly spending.","projects":[{"name":"Budget Tracker","bullets":["Boosted sales by 80%."]}]}', 1, 1)
        ) as provider:
            result = await suggest_builder_summary(request, {})
        self.assertIn("Python Developer", provider.call_args.args[2][1]["content"])
        self.assertEqual([p["source_index"] for p in result["projects"]], [0, 1])
        self.assertEqual(result["projects"][1]["bullets"], request.resume["projects"][1]["bullets"])
        self.assertIn("monthly spending", result["summary"])
        pdf = await main.resume_pdf(main.DocxRequest(resume={**request.resume, **result}, page_mode="one"), {})
        pages = PdfReader(io.BytesIO(pdf.body)).pages
        self.assertEqual(len(pages), 1)
        text = pages[0].extract_text()
        self.assertNotIn("80%", text)
        self.assertTrue(result["ai_edits"]["suggestions"])
        self.assertIn("Portfolio", text)

    async def test_missing_generation_does_not_fake_a_summary(self):
        with patch("app.main.complete_resume", side_effect=TimeoutError()), self.assertRaises(HTTPException) as err:
            await suggest_builder_summary(BuilderSummaryRequest(resume={"name": "Test"}), {})
        self.assertEqual(err.exception.status_code, 502)
