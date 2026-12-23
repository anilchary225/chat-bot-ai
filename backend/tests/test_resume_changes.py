import unittest
from app import resume
from app.resume_copy import apply_ai_copy


class ResumeChanges(unittest.TestCase):
    def test_categorize(self):
        draft = {"skills": [{"group": "Languages", "items": ["Java"]}]}
        enabled = ["Python", "MongoDB", "Docker", "React", "TensorFlow"]
        resume.apply_tailoring_skills(draft, [{"skill": k} for k in enabled], enabled)
        grouped = {g["group"]: g["items"] for g in draft["skills"]}
        self.assertEqual(grouped["Languages"], ["Java", "Python"])
        self.assertEqual(grouped["Cloud & DevOps"], ["Docker"])
        self.assertEqual(grouped["Databases"], ["MongoDB"])
        self.assertEqual(grouped["Frontend"], ["React"])
        self.assertEqual(grouped["AI & Machine Learning"], ["TensorFlow"])

    def test_job_edits_are_checked_independently(self):
        job = {"title": "Intern", "company": "Example", "bullets": [
            "Created Python endpoints for monthly spending reports to help students review their expenses.", "Tested login forms."]}
        draft = resume.clean_resume({"experience": [job]}, "experienced")
        edits = apply_ai_copy(draft, {"experience": [
            {**job, "bullets": ["Built Python endpoints to help students review expenses through monthly spending reports.", "Increased revenue by 95%."]}
        ]}, resume.resume_to_text(draft), "Developer")
        self.assertEqual(edits["experience"], ["Example"])
        self.assertEqual(draft["experience"][0]["bullets"],
                         ["Built Python endpoints to help students review expenses through monthly spending reports.", "Tested login forms."])
        self.assertIn("new number", edits["warnings"][0])

    def test_team_credit_warning_does_not_overwrite_text(self):
        facts = ["Helped the team develop Python endpoints for monthly expense reports.",
                 "Created React forms for recording purchases and assigning categories."]
        project = {"name": "Tracker", "bullets": facts}
        edits = ["Developed Python endpoints for the team to create monthly reports on expenses.",
                 "Built React forms for recording purchases and assigning a category to each purchase."]
        draft = {"projects": [project], "experience": []}
        flags = apply_ai_copy(draft, {"projects": [{"name": "Tracker", "bullets": edits}]}, " ".join(facts))
        self.assertEqual(project["bullets"], [facts[0], edits[1]])
        self.assertIn("attribution", flags["warnings"][0])

    def test_generic_skill_labels_are_replaced(self):
        draft = {"skills": [{"group": "Languages", "items": ["Java"]},
                            {"group": "Additional", "items": ["Python"]},
                            {"group": "Other Skills", "items": ["Git"]},
                            {"group": "Job Related", "items": ["Docker"]}]}
        resume.regroup_skills(draft)
        self.assertEqual({g["group"]: g["items"] for g in draft["skills"]},
                         {"Languages": ["Java", "Python"], "Tools": ["Git"], "Cloud & DevOps": ["Docker"]})
