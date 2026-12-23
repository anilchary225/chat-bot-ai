import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi import HTTPException

from app import agents, agent_extras


class AgentReliability(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.agent = {"_id": "a", "name": "Bot", "business_name": "Shop",
                      "settings": agents.default_settings("Bot", "Shop")}

    async def test_alert_and_report_use_saved_recipient(self):
        db = MagicMock()
        self.agent["settings"] = agents.clean_settings(
            {"emails": {"owner_email": " team@example.org "}}, self.agent["settings"])
        db.agents.find_one = AsyncMock(return_value=self.agent)
        db.agents.update_one = AsyncMock()
        db.agent_leads.find_one = AsyncMock(return_value={"fields": {"name": "Visitor"}})
        with patch.object(agent_extras, "get_db", return_value=db), \
             patch.object(agent_extras, "deliver", new_callable=AsyncMock) as delivery, \
             patch.object(agent_extras, "leads_for_export", AsyncMock(return_value=(None, ["Date"], []))):
            await agent_extras.process_new_lead("a", "lead")
            await agent_extras.send_report(self.agent, 7)
            self.assertEqual([call.args[2:4] for call in delivery.await_args_list],
                             [("team@example.org", "owner_alert"), ("team@example.org", "report")])
            db.users.find_one.assert_not_called()
            db.users.find_one = AsyncMock(return_value={"email": "login@example.org"})
            self.agent["settings"]["emails"]["owner_email"] = ""
            self.assertEqual(await agent_extras.owner_address(self.agent), "login@example.org")

    def test_invalid_address_rejected(self):
        with self.assertRaises(HTTPException):
            agents.clean_settings({"emails": {"owner_email": "broken"}}, self.agent["settings"])

    def test_policy(self):
        text = "Items can only be cancelled before dispatch."
        self.agent["profile"] = {"policies": [{"title": "Cancellation policy", "text": text}]}
        self.assertEqual(agents.policy_answer(self.agent, "What's your cancellation policy?"), text)
        self.assertIsNone(agents.policy_answer(self.agent, "What is your refund policy?"))
        line = "Cancellation policy: " + text
        self.assertEqual(agents.clean_policy_reply(line + '\n\nCancellation policy: tone typo'), line)
