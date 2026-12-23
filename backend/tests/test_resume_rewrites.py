import io
import json
import unittest
from unittest.mock import AsyncMock, patch

from pypdf import PdfReader
from app import main, resume

ROLE = "Full Stack Developer"
JD = "Full Stack Developer. Required skills: Python, React, SQL, FastAPI, Docker, Git."
PROJECT = {
    "name": "Budget Tracker", "tech": "React, Python, FastAPI, SQL",
    "bullets": ["Built a web application to help students track daily expenses and review spending on food, books and travel within their monthly budgets.",
                "Created React forms for recording purchases and assigning categories.",
                "Developed FastAPI endpoints in Python to store expenses in a SQL database.",
                "Displayed monthly spending by category so students could review their budgets."],
}
DRAFT = {"name": "Example Candidate", "projects": [PROJECT],
         "skills": [{"group": "Tools", "items": ["Python", "SQL", "React"]}]}
EDIT = {
    "summary": "Entry-level Full Stack Developer with hands-on experience building web applications with Python and React. Developed an expense tracker that helps students record purchases, assign categories and review their monthly spending and assess their budgets. Project work includes creating React forms and developing FastAPI endpoints to store expense data in SQL. Aims to contribute to web development across the user interface and backend with Python and FastAPI.",
    "projects": [{**PROJECT, "bullets": [
        "Developed a web application for students to track their daily expenses and review their spending on food, books and travel within their monthly budgets.",
        "Built React forms for recording purchases and assigning a category to each purchase.",
        "Created Python endpoints with FastAPI to store expense data in a SQL database.",
        "Presented monthly spending for each category so students could assess their budgets.",
    ]}],
}


class ResumeRewriteTests(unittest.IsolatedAsyncioTestCase):
    async def test_mocked_ai_facts_names_order_and_pdf_are_preserved_safely(self):
        source_resume = {
            "name": "Taylor Example", "candidate_type": "fresher",
            "skills": [{"group": "Programming Languages", "items": ["Python"]}],
            "projects": [{"name": "Expense Tracker", "tech": "Python", "bullets": [
                "Built a Python app that lets students record daily expenses.",
                "Created a monthly spending summary for students.",
            ]}, {"name": "Calendar App", "tech": "Python", "bullets": [
                "Built a Python calendar app for students.",
            ]}],
            "experience": [{"title": "Developer Intern", "company": "Sample Co", "bullets": [
                "Helped test Python pages.", "Documented issues found during testing.",
            ]}],
        }
        ai = {
            **source_resume,
            "summary": "Entry-level Python Developer who built an expense tracker for students. Experienced with Kafka and Agile. Seeking to help Google users save 35% through system design.",
            "skills": [{"group": "Programming Languages", "items": ["Python", "Kafka"]},
                       {"group": "Job Related", "items": ["Tableau"]}],
            "projects": [
                {"name": "Calendar App", "tech": "Python", "bullets": [
                    "Created a Python calendar app for students."]},
                {"name": "Expense Tracker App", "tech": "Python",
                 "bullets": ["Created a Python app for students to record daily expenses.",
                             "Prepared monthly spending summaries for students."]},
                {"name": "Fake Project", "tech": "Kafka", "bullets": ["Built a Kafka system for Google users."]},
            ],
            "experience": [{"title": "Developer Intern", "company": "Sample Co", "bullets": [
                "Assisted with testing Python pages.", "Recorded issues discovered during testing.",
            ]}],
        }
        source = resume.resume_to_text(resume.clean_resume(source_resume, "fresher", preserve_experience=True))
        with patch.object(main, "complete_resume", AsyncMock(return_value=json.dumps(ai))), \
             patch.object(main, "record_generated_resume", AsyncMock()):
            result = await main.resume_tailor(main.TailorRequest(
                resume_text=source, target_role="Python Developer",
                job_description="Python Developer. Required Python and Kafka.", confirmed_skills=[]), {})
        pdf, _, _ = resume.render_builder_pdf(result["resume"], "two")
        pdf_text = " ".join(" ".join(page.extract_text() for page in PdfReader(io.BytesIO(pdf)).pages).split())
        self.assertNotIn("Google", pdf_text)
        self.assertNotIn("Kafka", pdf_text)
        self.assertNotIn("Fake Project", pdf_text)
        self.assertNotIn("Tableau", pdf_text)
        self.assertEqual(pdf_text.count("Expense Tracker"), 1)
        self.assertLess(pdf_text.index("Expense Tracker"), pdf_text.index("Calendar App"))
        self.assertLess(pdf_text.index("Created a Python app"), pdf_text.index("Prepared monthly"))
        self.assertLess(pdf_text.index("Helped test Python pages"), pdf_text.index("Recorded issues"))

    async def test_builder_and_ats_share_rewrites_and_toggle_is_reversible(self):
        with patch.object(main, "builder_guidance", AsyncMock(return_value=EDIT)), \
             patch.object(main, "record_generated_resume", AsyncMock()):
            guided = await main.suggest_builder_summary(main.BuilderSummaryRequest(
                resume=DRAFT, target_role=ROLE, job_description=JD, refine_work=True), {})
            tailored = await main.resume_tailor(main.TailorRequest(
                resume=DRAFT, target_role=ROLE, job_description=JD), {})
        self.assertTrue(guided["ai_edits"]["summary"])
        self.assertEqual(guided["projects"][0]["bullets"], EDIT["projects"][0]["bullets"])
        self.assertEqual(tailored["resume"]["projects"][0]["bullets"], guided["projects"][0]["bullets"])
        pdf, _, pages = resume.render_builder_pdf(tailored["resume"], "one")
        self.assertEqual(pages, 1)
        text = PdfReader(io.BytesIO(pdf)).pages[0].extract_text()
        self.assertIn(len(text.split("PROFESSIONAL SUMMARY")[1].split("SKILLS")[0].strip().splitlines()), (4, 5))
        self.assertEqual(len(text.split("PROJECTS")[-1].split("Developed a web application")[1].split("- Built React")[0].strip().splitlines()), 2)
        scores = []
        for extra in (["Docker"], []):
            review = await main.review_tailored_skills(main.TailoredSkillReview(
                resume=tailored["base_resume"], job_description=JD,
                selected_skills=tailored["selected_skills"] + extra), {})
            self.assertEqual("Docker" in review["text"], bool(extra))
            scores.append(review["after"]["score"])
        self.assertGreater(scores[0], scores[1])
        self.assertEqual(scores[1], tailored["after"]["score"])

    async def test_upload_and_single_project(self):
        source = resume.resume_to_text(resume.clean_resume(DRAFT, "fresher"))
        with patch.object(main, "complete_resume", AsyncMock(return_value=json.dumps({**DRAFT, **EDIT}))), \
             patch.object(main.settings, "resume_bedrock_model_id", "fixture"), \
             patch.object(main, "record_generated_resume", AsyncMock()):
            result = await main.resume_tailor(main.TailorRequest(
                resume_text=source, target_role=ROLE, job_description=JD), {})
            coached = await main.optimize_builder_project(main.ProjectOptimizeRequest(
                project_name=PROJECT["name"], details="\n".join(PROJECT["bullets"]),
                project_tools=PROJECT["tech"], target_role=ROLE), {})
        self.assertEqual(result["ai_edits"]["projects"], [PROJECT["name"]])
        self.assertTrue(coached["model_assisted"])
        self.assertEqual(coached["bullets"], result["resume"]["projects"][0]["bullets"])

    async def test_ai_copy_survives_review_and_both_exports(self):
        from docx import Document
        generated = ["Shipped a new interface.", "Reduced costs by 90%.", "Shipped a new interface."]
        summary = "Entry-level developer focused on expense tracking."
        raw = {**DRAFT, "summary": summary, "projects": [{**PROJECT, "bullets": generated}]}
        with patch.object(main, "complete_resume", AsyncMock(return_value=json.dumps(raw))) as ai, \
             patch.object(main, "record_generated_resume", AsyncMock()):
            response = await main.resume_tailor(main.TailorRequest(
                resume_text=resume.resume_to_text(resume.clean_resume(DRAFT)), job_description=JD), {})
        self.assertEqual(ai.await_count, 6)  # four section calls, one summary retry, one bullet retry
        self.assertTrue(any("bullet count changed" in w for w in response["ai_edits"]["warnings"]))
        review = await main.review_tailored_skills(main.TailoredSkillReview(
            resume=response["base_resume"], job_description=JD, selected_skills=["Docker"]), {})
        self.assertEqual(review["resume"]["summary"], summary)
        self.assertEqual(review["resume"]["projects"][0]["bullets"], PROJECT["bullets"])
        payload = main.DocxRequest(resume=review["resume"], page_mode="one")
        pdf = await main.resume_pdf(payload, {})
        doc = await main.resume_docx(payload, {})
        for text in (PdfReader(io.BytesIO(pdf.body)).pages[0].extract_text(),
                     " ".join(p.text for p in Document(io.BytesIO(doc.body)).paragraphs)):
            self.assertIn(summary, text)
            self.assertNotIn(generated[0], text)
            self.assertNotIn("Reduced costs by 90%", text)
