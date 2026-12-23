import io
import unittest

from docx import Document
from pypdf import PdfReader

from app import resume


class TemplateTests(unittest.TestCase):
    def test_template_content_and_style(self):
        for profile in ("fresher", "experienced"):
            styles = set()
            for key in resume.TEMPLATES:
                with self.subTest(profile=profile, template=key):
                    draft = resume.clean_resume({
                        "name": "Sample Candidate", "template": key,
                        "projects": [{"name": "Tracker", "bullets": ["Tracked expenses."]}],
                        "experience": [{"title": "Intern", "company": "Example", "bullets": ["Checked totals."]}],
                    }, profile, preserve_experience=True)
                    pdf, scale, pages = resume.render_builder_pdf(draft, "one")
                    self.assertEqual(pages, 1)
                    page = PdfReader(io.BytesIO(pdf)).pages[0]
                    doc = Document(io.BytesIO(resume.render_docx(draft, scale)))
                    for text in (page.extract_text(), " ".join(p.text for p in doc.paragraphs)):
                        for evidence in ("Tracker", "Tracked expenses", "Checked totals"):
                            self.assertIn(evidence, text)
                    styles.add(str(doc.paragraphs[0].runs[0].font.color.rgb))
            self.assertEqual(len(styles), len(resume.TEMPLATES))

    def test_stacked_layouts_preserve_links_and_project_details(self):
        for key in ("classic-clean", "modern-blue", "minimal-slate"):
            draft = resume.clean_resume({
                "template": key, "name": "Sample Candidate",
                "contact": {"email": "example@example.org", "phone": "1234567890", "location": "Hyderabad"},
                "projects": [{"name": "Tracker", "tech": "Python", "bullets": ["Tracked expenses."]}],
                "experience": [{"title": "Intern", "company": "Example"}],
            })
            pdf, scale, pages = resume.render_builder_pdf(draft, "one")
            self.assertEqual(pages, 1)
            page = PdfReader(io.BytesIO(pdf)).pages[0]
            self.assertTrue(page.get("/Annots"))
            doc = Document(io.BytesIO(resume.render_docx(draft, scale)))
            for text in (page.extract_text(), " ".join(p.text for p in doc.paragraphs)):
                self.assertIn("Tech Stack: Python", text)
                self.assertIn("Key Features:", text)
                if key == "classic-clean":
                    self.assertLess(text.index("EXPERIENCE"), text.index("PROJECTS"))
                else:
                    self.assertLess(text.index("PROJECTS"), text.index("EXPERIENCE"))

    def test_all_template_ids_have_structural_section_orders(self):
        orders = {}
        for key in resume.TEMPLATES:
            draft = resume.clean_resume({"template": key, "projects": [{"name": "P"}],
                                         "experience": [{"title": "Role"}], "education": [{"degree": "BSc"}]})
            orders[key] = tuple(section for section, _ in resume._resume_sections(draft))
        self.assertNotEqual(orders["classic"], orders["modern"])
        self.assertNotEqual(orders["classic-clean"], orders["modern-blue"])
        self.assertNotEqual(orders["modern-blue"], orders["minimal-slate"])
        self.assertGreaterEqual(len(set(orders.values())), 7)

    def test_certification_text_is_not_bold_in_docx(self):
        draft = resume.clean_resume({"name": "Sample Candidate", "certifications": [
            {"name": "Python Foundations", "issuer": "Example Academy"}
        ]})
        _, scale, _ = resume.render_builder_pdf(draft, "one")
        doc = Document(io.BytesIO(resume.render_docx(draft, scale)))
        paragraph = next(p for p in doc.paragraphs if "Python Foundations" in p.text)
        self.assertTrue(paragraph.runs)
        self.assertTrue(all(run.bold is not True for run in paragraph.runs))

    def test_invalid_template_falls_back(self):
        self.assertEqual(resume.clean_resume({"template": ["unknown"]})["template"], "classic")
