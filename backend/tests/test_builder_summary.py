import unittest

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

        result = await suggest_builder_summary(payload, {"_id": "test-user"})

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

        result = await suggest_builder_summary(payload, {"_id": "test-user"})

        self.assertEqual(result["target_role"], "Python Developer")
        self.assertIn("Entry-level Python Developer", result["summary"])
        self.assertIn("built a Python script to validate and clean CSV files", result["summary"])

    async def test_drafts_a_general_summary_when_resume_does_not_support_a_role_suggestion(self):
        payload = BuilderSummaryRequest(resume={
            "name": "Example Candidate", "candidate_type": "fresher",
            "projects": [{"name": "CSV Cleaner", "tech": "Python",
                           "bullets": ["Built a Python script to clean CSV files."]}],
        })

        result = await suggest_builder_summary(payload, {"_id": "test-user"})

        self.assertEqual(result["roles"], [])
        self.assertEqual(result["target_role"], "")
        self.assertTrue(result["summary"].startswith("Early-career candidate"))
        self.assertIn("CSV Cleaner", result["summary"])
