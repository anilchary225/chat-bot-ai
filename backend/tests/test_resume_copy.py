import unittest

from app.resume_copy import apply_ai_copy, problem

SOURCE = "Acme. Web Developer Intern. Wrote SQL queries for monthly reports. Helped test React pages."


def draft():
    return {"candidate_type": "fresher", "summary": "fallback", "projects": [], "experience": [{
        "title": "Web Developer Intern", "company": "Acme",
        "bullets": ["Wrote SQL queries for monthly reports", "Helped test React pages"]}]}


class ResumeCopyTests(unittest.TestCase):
    def test_natural_rewording_is_accepted(self):
        self.assertEqual(problem("Authored clear SQL queries to simplify monthly reporting", SOURCE), "")

    def test_invented_facts_are_rejected(self):
        for text in ("Cut report time by 40%", "Built pipelines with Kafka", "Led a team on reports"):
            self.assertTrue(problem(text, SOURCE), text)

    def test_bullets_keep_ai_order_and_flag_hedge_change(self):
        result = draft()
        guidance = {"experience": [{"title": "Web Developer Intern", "company": "Acme", "bullets": [
            "Authored SQL queries that supported monthly reporting", "Tested React pages"]}]}
        edits = apply_ai_copy(result, guidance, SOURCE)
        self.assertTrue(any("attribution" in w for w in edits["warnings"]))
        self.assertEqual(result["experience"][0]["bullets"], [
            "Authored SQL queries that supported monthly reporting", "Helped test React pages"])
        self.assertEqual(result["summary"], "fallback")
