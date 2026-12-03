import io
import re
import unittest

from docx import Document
from pypdf import PdfReader

from app import resume


class BuilderSectionOrderTest(unittest.TestCase):
    def test_builder_pdf_docx_and_text_follow_same_order_without_reordering_tailoring(self):
        draft = resume.clean_resume({
            "name": "Sample Candidate",
            "education": [{"degree": "Engineering"}],
            "skills": [{"group": "Languages", "items": ["Python"]}],
            "experience": [{"title": "Intern", "bullets": ["Wrote Python scripts."]}],
            "projects": [{"name": "Sample Project", "bullets": ["Built a dashboard."]}],
        })
        pdf, scale, pages = resume.render_builder_pdf(draft, "one")
        self.assertEqual(pages, 1)
        pdf_text = PdfReader(io.BytesIO(pdf)).pages[0].extract_text()
        docx_text = "\n".join(
            p.text for p in Document(io.BytesIO(resume.render_docx(draft, scale, builder_order=True))).paragraphs
        )
        def sections(text):
            return re.findall(r"(?m)^(EDUCATION|SKILLS|EXPERIENCE|PROJECTS)$", text)
        expected = ["EDUCATION", "SKILLS", "EXPERIENCE", "PROJECTS"]
        for text in (pdf_text, docx_text, resume.resume_to_text(draft, builder_order=True)):
            self.assertEqual(sections(text), expected)
            self.assertIn("Built a dashboard.", text)
        self.assertEqual(sections(resume.resume_to_text(draft)), ["EDUCATION", "PROJECTS", "SKILLS", "EXPERIENCE"])
