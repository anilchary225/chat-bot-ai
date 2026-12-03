import unittest
from unittest.mock import AsyncMock, patch

from app import resume_inference as service


class ResumeInferenceTests(unittest.IsolatedAsyncioTestCase):
    messages = [{"role": "user", "content": "Synthetic résumé project draft."}]
    model = "global.amazon.ergo-1.0"

    async def test_configured_ergo_supplies_valid_resume(self):
        raw = '{"projects":[{"name":"Demo"}]}'
        with patch.object(service.settings, "resume_bedrock_model_id", self.model), \
             patch.object(service, "_invoke_ergo", return_value=(raw, 30, 45)) as ergo, \
             patch.object(service, "complete_chat", new_callable=AsyncMock) as fallback:
            self.assertEqual(await service.complete_resume(self.messages, temperature=0), raw)
            ergo.assert_called_once_with(self.model, service.settings.aws_region, self.messages)
            fallback.assert_not_called()

    async def test_errors_or_unusable_payloads_fall_back(self):
        for response in (TimeoutError(), ("{}", 1, 2), ("not JSON", 1, 2)):
            with self.subTest(response=response), \
                 patch.object(service.settings, "resume_bedrock_model_id", self.model), \
                 patch.object(service, "_invoke_ergo", side_effect=response if isinstance(response, Exception) else None,
                              return_value=response), \
                 patch.object(service, "complete_chat", new_callable=AsyncMock, return_value="fallback") as fallback:
                self.assertEqual(await service.complete_resume(self.messages, temperature=0.3), "fallback")
                fallback.assert_awaited_once_with(self.messages, temperature=0.3, max_tokens=4000)

    async def test_disabled_or_explicit_retry_does_not_call_ergo(self):
        for model, prefer in (("", True), (self.model, False)):
            with patch.object(service.settings, "resume_bedrock_model_id", model), \
                 patch.object(service, "_invoke_ergo") as ergo, \
                 patch.object(service, "complete_chat", new_callable=AsyncMock, return_value="default"):
                self.assertEqual(await service.complete_resume(self.messages, temperature=0, prefer_ergo=prefer), "default")
                ergo.assert_not_called()
