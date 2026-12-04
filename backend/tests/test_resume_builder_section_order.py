import io
import json
import unittest
from unittest.mock import AsyncMock, patch

from docx import Document
from pypdf import PdfReader

from app import resume


class BuilderSectionOrderTest(unittest.TestCase):
    def test_pdf_docx_and_text_share_one_order_for_each_profile(self):
        content = {
            "name": "Sample Candidate",
            "summary_title": "Objective",
            "summary": "Built reporting tools and tested Python scripts for daily use.",
            "education": [{"degree": "Engineering"}],
            "skills": [{"group": "Languages", "items": ["Python"]}],
            "experience": [{"title": "Intern", "bullets": ["Wrote Python scripts."]}],
            "projects": [{"name": "Sample Project", "bullets": ["Built a dashboard."]}],
            "certifications": [{"name": "Python Basics"}],
            "personal": [{"label": "Date of Birth", "value": "12 January 2001"}],
        }
        orders = {
            "fresher": ["PROFESSIONAL SUMMARY", "EDUCATION", "SKILLS", "EXPERIENCE", "PROJECTS", "CERTIFICATIONS"],
            "experienced": ["PROFESSIONAL SUMMARY", "EXPERIENCE", "PROJECTS", "TECHNICAL SKILLS", "EDUCATION", "CERTIFICATES"],
        }
        for profile, expected in orders.items():
            with self.subTest(profile=profile):
                draft = resume.clean_resume(content, profile)
                pdf, scale, pages = resume.render_builder_pdf(draft, "one")
                self.assertEqual(pages, 1)
                pdf_text = PdfReader(io.BytesIO(pdf)).pages[0].extract_text()
                docx_text = "\n".join(
                    p.text for p in Document(io.BytesIO(resume.render_docx(draft, scale))).paragraphs
                )
                for text in (pdf_text, docx_text, resume.resume_to_text(draft)):
                    self.assertEqual([line for line in text.splitlines() if line in expected], expected)
                    self.assertIn("Built a dashboard.", text)
                    self.assertNotIn("\nOBJECTIVE\n", text)
                    self.assertNotIn("12 January 2001", text)
                    self.assertNotIn("\nPERSONAL\n", text)

    def test_pdf_expands_ligatures_from_saved_drafts(self):
        draft = resume.clean_resume({
            "name": "Sample Candidate",
            "summary": "Pro\ufb01cient in veri\ufb01cation and o\ufb03ce software.",
            "projects": [{"name": "Pro\ufb01le \ufb01lter", "bullets": ["Improved e\ufb03ciency."]}],
            "certifications": [{"name": "Certi\ufb01ed", "issuer": "Café Academy"}],
        })
        self.assertEqual(draft["summary"], "Proficient in verification and office software.")
        # A saved draft reaching the renderer directly can still contain a ligature.
        draft["projects"][0]["bullets"].append("Fixed an upload \ufb02ow.")
        data, _, _ = resume.render_builder_pdf(draft, "one")
        text = PdfReader(io.BytesIO(data)).pages[0].extract_text()
        extracted = " ".join(text.split())
        for expected in ("Proficient in verification and office software.", "Profile filter",
                         "Improved efficiency.", "Fixed an upload flow.", "Certified", "Café Academy"):
            self.assertIn(expected, extracted)
        self.assertNotIn("■", text)


class TailoringWorkflowTest(unittest.IsolatedAsyncioTestCase):
    async def test_inline_projects_and_confirmed_mentioned_skill_reach_exports(self):
        from app import main

        source = """Sample Candidate
sample@example.com
EDUCATION
B.Tech in Engineering
SKILLS
Python
EXPERIENCE
Intern
- Wrote Python scripts for the reporting tool.
PROJECTS
Campus Notes Search Tech: Python, Flask. Key Features: Built a search API for class notes.
Added a filter for course names.
Course Dashboard Tech: Python, Pandas.
Built a dashboard to summarize enrolments.
CERTIFICATIONS
"""
        jd = "The engineering team uses Python and values testing for its web applications."
        mock_draft = {
            "name": "Sample Candidate",
            "contact": {"email": "sample@example.com"},
            "education": [{"degree": "B.Tech in Engineering"}],
            "skills": [{"items": ["Python"]}],
            "experience": [{"title": "Intern"}],
            "projects": [],
            "changes": ["Added Kubernetes."],
        }
        analysis_response = await main.resume_analyze(jd, file=None, resume_text=source, project_notes="", builder_resume="", user={})
        self.assertIn({"skill": "Testing", "supported": False, "listed": False, "missing": True}, analysis_response["skill_choices"])
        self.assertEqual(analysis_response["analysis"]["keyword_score"], 50)

        with (
            patch.object(main, "complete_resume", AsyncMock(return_value=json.dumps(mock_draft))),
            patch.object(main, "record_generated_resume", AsyncMock()),
        ):
            original = await main.resume_tailor(main.TailorRequest(resume_text=source, job_description=jd), user={})
            confirmed = await main.resume_tailor(main.TailorRequest(
                resume_text=source, job_description=jd, confirmed_skills=["Testing", "Invented Skill"],
            ), user={})

        self.assertNotIn("Testing", original["selected_skills"])
        self.assertEqual(original["after"]["keyword_score"], 50)
        self.assertIn("Testing", confirmed["selected_skills"])
        self.assertEqual(confirmed["after"]["keyword_score"], 100)
        self.assertGreater(confirmed["after"]["score"], original["after"]["score"])
        self.assertNotIn("Invented Skill", confirmed["text"])
        self.assertNotIn("Added Kubernetes.", confirmed["resume"]["changes"])

        review = await main.review_tailored_skills(main.TailoredSkillReview(
            resume=confirmed["base_resume"], job_description=jd, selected_skills=["Python"],
        ), user={})
        self.assertEqual(review["after"]["keyword_score"], 50)
        self.assertEqual(review["resume"]["projects"], confirmed["resume"]["projects"])
        for project in confirmed["resume"]["projects"]:
            self.assertTrue(project["bullets"])
        self.assertEqual(len(confirmed["resume"]["projects"]), 2)

        request = main.DocxRequest(resume=confirmed["resume"], tailored=True)
        pdf = await main.resume_pdf(request, user={})
        docx = await main.resume_docx(request, user={})
        preview = await main.resume_pdf(main.DocxRequest(resume=confirmed["resume"], page_mode="one"), user={})
        self.assertEqual(pdf.headers["X-Resume-Pages"], preview.headers["X-Resume-Pages"])
        guided_docx = await main.resume_docx(main.DocxRequest(resume=confirmed["resume"], page_mode="one"), user={})
        self.assertEqual(
            Document(io.BytesIO(docx.body)).element.xml,
            Document(io.BytesIO(guided_docx.body)).element.xml,
        )
        self.assertEqual(PdfReader(io.BytesIO(pdf.body)).pages[0].extract_text(),
                         PdfReader(io.BytesIO(preview.body)).pages[0].extract_text())
        pdf_text = "\n".join(page.extract_text() for page in PdfReader(io.BytesIO(pdf.body)).pages)
        docx_text = "\n".join(p.text for p in Document(io.BytesIO(docx.body)).paragraphs)
        for text in (confirmed["text"], pdf_text, docx_text):
            self.assertIn("Course Dashboard", text)
            self.assertIn("Built a dashboard", text)
            self.assertIn("Testing", text)
            self.assertLess(text.index("SKILLS"), text.index("PROJECTS"))

    async def test_builder_handoff_keeps_fields_and_renders_four_summary_lines(self):
        from app import main

        draft = {
            "name": "Sample Candidate",
            "summary": "Interested in technology.",
            "education": [{"degree": "Engineering", "school": "Sample College"}],
            "skills": [{"group": "Languages", "items": ["Python"]}],
            "projects": [{
                "name": "Campus Notes Search",
                "tech": "Python, Flask",
                "live_url": "https://example.com/notes",
                "bullets": [
                    "Built a Python API for students to search class notes by course name.",
                    "Added keyword filters to find matching notes across the uploaded documents.",
                    "Implemented a Flask endpoint that returns the relevant passages from a search.",
                ],
            }],
            "certifications": [{"name": "Python Basics", "issuer": "Sample Academy"}],
        }
        jd = "We are hiring a Software Developer with Python and testing experience."
        analysis = await main.resume_analyze(
            jd, file=None, resume_text=None, project_notes="",
            builder_resume=json.dumps({"resume": draft}), user={},
        )
        with patch.object(main, "record_generated_resume", AsyncMock()):
            result = await main.resume_tailor(main.TailorRequest(
                resume=draft, job_description=jd, target_role="Software Developer",
                confirmed_skills=["Testing"],
            ), user={})

        self.assertEqual(result["resume"]["certifications"], draft["certifications"])
        self.assertEqual(result["resume"]["projects"][0]["live_url"], draft["projects"][0]["live_url"])
        self.assertEqual(result["resume"]["projects"][0]["bullets"], draft["projects"][0]["bullets"])
        self.assertIn("Updated the Professional Summary.", result["resume"]["changes"])
        self.assertIn("Added to Skills: Testing.", result["resume"]["changes"])
        pdf = await main.resume_pdf(main.DocxRequest(resume=result["resume"], page_mode="one"), user={})
        plain_pdf = PdfReader(io.BytesIO(pdf.body)).pages[0].extract_text()
        rows = plain_pdf.split("PROFESSIONAL SUMMARY\n")[1].split("EDUCATION")[0].strip().splitlines()
        self.assertEqual(len(rows), 4)
        self.assertEqual(" ".join(rows), result["resume"]["summary"])
        self.assertIn("Sample Academy", plain_pdf)

        review = await main.review_tailored_skills(main.TailoredSkillReview(
            resume=result["base_resume"], job_description=jd, source_text=analysis["resume_text"],
            selected_skills=["Python"],
        ), user={})
        self.assertNotIn("Added to Skills: Testing.", review["resume"]["changes"])
        self.assertIn("Updated the Professional Summary.", review["resume"]["changes"])
