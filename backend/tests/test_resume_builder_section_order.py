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
        jd = "The engineering team uses Python and values SQL for its web applications."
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
        self.assertIn({"skill": "SQL", "supported": False, "listed": False, "missing": True}, analysis_response["skill_choices"])
        self.assertEqual(analysis_response["analysis"]["keyword_score"], 50)

        with (
            patch.object(main, "complete_resume", AsyncMock(return_value=json.dumps(mock_draft))),
            patch.object(main, "record_generated_resume", AsyncMock()),
        ):
            original = await main.resume_tailor(main.TailorRequest(resume_text=source, job_description=jd), user={})
            confirmed = await main.resume_tailor(main.TailorRequest(
                resume_text=source, job_description=jd, confirmed_skills=["SQL", "Invented Skill"],
            ), user={})

        self.assertNotIn("SQL", original["selected_skills"])
        self.assertEqual(original["after"]["keyword_score"], 50)
        self.assertIn("SQL", confirmed["selected_skills"])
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
            self.assertIn("SQL", text)
            self.assertLess(text.index("SKILLS"), text.index("PROJECTS"))

    async def test_builder_handoff_keeps_fields_and_renders_four_summary_lines(self):
        from app import main

        draft = {
            "name": "Sample Candidate",
            "summary": "Interested in technology.",
            "education": [{"degree": "Engineering", "school": "Sample College"}],
            "skills": [{"group": "Languages", "items": ["Python"]}],
            "projects": [{
                "name": "Campus Notes Search to Improve Student Access to Course Materials",
                "tech": "Python, Flask",
                "live_url": "https://example.com/notes",
                "bullets": [
                    "Built a Python API for students to search class notes by course name.",
                    "Added keyword filters to find matching notes across the uploaded documents.",
                    "Implemented a Flask endpoint that returns the relevant passages from a search.",
                ],
            }],
            "experience": [{"title": "Software Development Intern", "bullets": [
                "Built reusable Python scripts to organize weekly reports, flag invalid records, and prepare the review dashboard for the support team.",
                "Developed a small reporting dashboard for support staff with filters that helped them review incoming requests by course and department.",
                "Documented the API routes and explained how to reproduce common data import errors for the next engineering intern.",
            ]}],
            "certifications": [{"name": "Python Basics", "issuer": "Sample Academy"}],
        }
        ai = patch.object(main, "builder_guidance", return_value={"summary": (
            "Entry-level Software Developer with experience using Python and Flask to build a search tool for students. "
            "Developed an API that lets students find class notes by course and filter results by keyword. "
            "During an internship, built Python scripts to organize weekly reports, flag invalid records and prepare a dashboard for support staff reviewing incoming requests. "
            "Aims to help teams build clear reporting tools and accessible search features."
        )})
        ai.start()
        self.addCleanup(ai.stop)
        jd = "We are hiring a Software Developer with Python, SQL and testing experience."
        analysis = await main.resume_analyze(
            jd, file=None, resume_text=None, project_notes="",
            builder_resume=json.dumps({"resume": draft}), user={},
        )
        with patch.object(main, "record_generated_resume", AsyncMock()):
            result = await main.resume_tailor(main.TailorRequest(
                resume=draft, job_description=jd, confirmed_skills=["SQL", "Testing"],
            ), user={})

        self.assertEqual(result["resume"]["certifications"], draft["certifications"])
        self.assertEqual(result["resume"]["projects"][0]["live_url"], draft["projects"][0]["live_url"])
        self.assertEqual(result["resume"]["projects"][0]["bullets"], draft["projects"][0]["bullets"])
        self.assertIn("Updated the Professional Summary.", result["resume"]["changes"])
        self.assertIn("Added to Skills: SQL.", result["resume"]["changes"])
        self.assertNotIn("Testing", result["selected_skills"])
        self.assertIn("Testing", result["after"]["missing"])
        self.assertTrue(result["resume"]["summary"].startswith("Entry-level Software Developer"))
        self.assertNotIn("to Improve Student Access to Course Materials", result["resume"]["summary"])
        pdf = await main.resume_pdf(main.DocxRequest(resume=result["resume"], page_mode="one"), user={})
        plain_pdf = PdfReader(io.BytesIO(pdf.body)).pages[0].extract_text()
        rows = plain_pdf.split("PROFESSIONAL SUMMARY\n")[1].split("EDUCATION")[0].strip().splitlines()
        self.assertEqual(len(rows), 4)
        self.assertEqual(" ".join(rows), result["resume"]["summary"])
        self.assertIn("Sample Academy", plain_pdf)
        self.assertNotIn("Testing", plain_pdf)
        self.assertIn("to Improve Student Access to Course Materials", plain_pdf)

        review = await main.review_tailored_skills(main.TailoredSkillReview(
            resume=result["base_resume"], job_description=jd, source_text=analysis["resume_text"],
            selected_skills=["Python"],
        ), user={})
        self.assertNotIn("Added to Skills: SQL.", review["resume"]["changes"])
        self.assertIn("Updated the Professional Summary.", review["resume"]["changes"])

        project_name = draft["projects"][0]["name"]
        with patch.object(main, "record_generated_resume", AsyncMock()):
            tested = await main.resume_tailor(main.TailorRequest(
                resume=draft, job_description=jd, project_name=project_name,
                project_notes="- Implementation: Tested class-note search with sample queries.",
            ), user={})
        self.assertIn("Testing", tested["after"]["matched"])
        self.assertIn("Tested class-note search with sample queries.", " ".join(tested["resume"]["projects"][0]["bullets"]))
        self.assertFalse(any("Testing" in group["items"] for group in tested["resume"]["skills"]))

    async def test_builder_optimizer_preserves_each_verified_bullet_in_order(self):
        from app import main
        from reportlab.pdfbase.pdfmetrics import stringWidth

        facts = [
            "Built a document search tool for student volunteers to find course notes and class handouts.",
            "Indexed uploaded files and displayed relevant passages in search results.",
            "Added a course filter.",
            "Used PostgreSQL to store class and document metadata.",
            "Tested search with sample queries.",
            "Checked results against the original course documents.",
        ]
        with patch.object(main, "complete_chat", AsyncMock(return_value=json.dumps({"order": list(range(len(facts)))}))):
            optimized = await main.optimize_builder_project(main.ProjectOptimizeRequest(
                details="\n".join(f"- {fact}" for fact in facts),
                project_tools="PostgreSQL, React",
            ), user={})
        bullets = optimized["bullets"]
        self.assertIn("PostgreSQL", optimized["tools"])
        self.assertNotIn("React", " ".join(bullets))
        self.assertIn("What did you build, change, or test with React?", optimized["prompts"])
        self.assertGreaterEqual(len(bullets), 3)
        self.assertEqual(bullets, facts)
        draft = resume.clean_resume({"name": "Sample Candidate", "projects": [{"name": "Document Search", "bullets": bullets}]})
        pdf, _, _ = resume.render_builder_pdf(draft, "one")
        pdf_text = " ".join(PdfReader(io.BytesIO(pdf)).pages[0].extract_text().split())
        for fact in facts:
            self.assertIn(fact, pdf_text)


    async def test_sparse_project_research_stays_separate_from_candidate_bullets(self):
        from app import main

        refs = [{"title": "Course Notes README", "url": "https://github.com/example/course-notes#readme",
                 "snippet": "This project uses React to render course search results."}]
        with patch.object(main, "project_references", AsyncMock(return_value=refs)) as search:
            result = await main.optimize_builder_project(main.ProjectOptimizeRequest(
                project_name="Course Notes", project_url="https://github.com/example/course-notes",
                details="Built a search screen for class notes.", project_tools="React",
            ), user={})
            search.assert_awaited_once_with("Course Notes", "https://github.com/example/course-notes")
            self.assertEqual(result["references"], refs)
            self.assertEqual(result["bullets"], ["Built a search screen for class notes."])
            self.assertNotIn("React", result["tools"])

        with patch.object(main, "project_references", AsyncMock(return_value=refs)):
            no_notes = await main.optimize_builder_project(
                main.ProjectOptimizeRequest(project_name="Course Notes", research_by_name=True), user={},
            )
        self.assertTrue(no_notes["researched"])
        self.assertEqual(no_notes["bullets"], [])
        self.assertEqual(no_notes["references"], refs)

    async def test_named_research_labels_matching_references_and_strips_link_queries(self):
        from app import project_research

        search_results = [
            {"title": "Course Notes app", "url": "https://example.com/app?tracking=1", "snippet": "Searches course notes."},
            {"title": "Another project", "url": "https://other.example/project", "snippet": "Uses React."},
        ]
        with patch.object(project_research, "web_search", AsyncMock(return_value=search_results)) as search:
            results = await project_research.project_references("Course Notes", "")
            search.assert_awaited_once_with('"Course Notes"', limit=8)
        self.assertEqual([item["url"] for item in results], ["https://example.com/app"])

    async def test_long_project_title_can_find_a_matching_short_public_name(self):
        from app import project_research

        unrelated = {"title": "HEXA TALK leadership meetup", "url": "https://example.com/event",
                     "snippet": "A business networking event."}
        matching = {"title": "Robotics work", "url": "https://example.com/hexatalk",
                    "snippet": "HEXA TALK uses speech recognition on a hexapod robot."}
        with patch.object(project_research, "web_search", AsyncMock(
            side_effect=[project_research.SearchError(), [unrelated], [matching, unrelated]],
        )) as search:
            results = await project_research.project_references(
                "HEXA TALK to Enhance Human-Robot Interaction through Speech Recognition", "",
            )
            self.assertEqual(search.await_count, 3)
            self.assertTrue(any(call.args == ('"HEXA TALK"',) for call in search.await_args_list))
        self.assertEqual([item["url"] for item in results], ["https://example.com/hexatalk"])

    async def test_public_author_can_disambiguate_the_project(self):
        import httpx

        from app import project_research

        excerpt = "Hexa Talk using ANN and DNN for the hexapod robot."
        response = httpx.Response(
            200,
            headers={"Content-Type": "text/event-stream"},
            text='event: message\ndata: ' + json.dumps({
                "id": 1, "result": {"content": [{"type": "text", "text": (
                    "Title: Robotics Team\nURL: https://example.com/team\nHighlights:\n"
                    f"Earlier project\n{excerpt}\n"
                )}]},
            }),
            request=httpx.Request("POST", "https://mcp.exa.ai/mcp"),
        )
        with (
            patch.object(httpx.AsyncClient, "post", AsyncMock(return_value=response)) as post,
            patch.object(project_research, "web_search", AsyncMock()) as primary,
        ):
            references = await project_research.project_references(
                "HEXA TALK to Enhance Human-Robot Interaction through Speech Recognition",
                "", hint="Robotics Team",
            )
            self.assertEqual(post.await_args.kwargs["json"]["params"]["arguments"]["query"],
                             "Robotics Team HEXA TALK publication")
            primary.assert_not_awaited()
        self.assertEqual(references, [
            {"title": "Robotics Team", "url": "https://example.com/team", "snippet": excerpt},
        ])

    async def test_unavailable_project_research_retains_bullets(self):
        from app import main

        with patch.object(main, "project_references", AsyncMock(side_effect=main.SearchError())):
            response = await main.optimize_builder_project(main.ProjectOptimizeRequest(
                details="Built a speech recognition tool.", project_name="HEXA TALK", research_by_name=True,
            ), user={})
        self.assertTrue(response["research_unavailable"])
        self.assertEqual(response["references"], [])
        self.assertEqual(response["bullets"], ["Built a speech recognition tool."])

    async def test_explicit_research_and_confirmed_context_update_the_suggestion(self):
        from app import main

        notes = (
            "Built speech recognition to help users control a hexapod. "
            "Tested voice commands with the robot. Reduced false commands during practice."
        )
        context = "The robot responds to spoken navigation commands."
        references = [{"title": "HEXA TALK", "url": "https://example.com/project", "snippet": context}]
        with (
            patch.object(main, "project_references", AsyncMock(return_value=references)) as search,
            patch.object(main, "complete_chat", AsyncMock(return_value='{"order":[0,1,2]}')),
        ):
            result = await main.optimize_builder_project(main.ProjectOptimizeRequest(
                details=notes, project_name="HEXA TALK", research_by_name=True,
            ), user={})
            self.assertEqual(result["prompts"], [])
            search.assert_awaited_once()
            self.assertNotIn(context, " ".join(result["bullets"]))

            confirmed = await main.optimize_builder_project(main.ProjectOptimizeRequest(
                details=notes, confirmed_context=[context],
            ), user={})
            search.assert_awaited_once()
        self.assertIn(context, " ".join(confirmed["bullets"]))
        self.assertNotIn("Project context:", " ".join(confirmed["bullets"]))
        self.assertIn("Tested voice commands with the robot.", " ".join(confirmed["bullets"]))
