"""Offline failover tests; no real keys, network calls or AI quota required."""
import json
import time
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import httpx
from app import openrouter as router


def tokens(*events):
    return ''.join('data: ' + json.dumps(e) + '\n\n' for e in events) + 'data: [DONE]\n\n'


def chunk(text):
    return {"choices": [{"delta": {"content": text}}]}


class KeyFailoverTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        router._cooldowns.clear()
        self.calls = []
        self.settings = SimpleNamespace(openrouter_api_key='first', openrouter_api_key_2='second',
                                        openrouter_api_key_3='third', openrouter_model='openrouter/free',
                                        openrouter_base_url='https://example.invalid/api/v1',
                                        bedrock_model_id='', aws_region='ap-southeast-2',
                                        llm_max_input_chars=160000, llm_max_output_tokens=4000)
        self.settings_patch = patch.object(router, 'settings', self.settings)
        self.settings_patch.start()
        self.client_class = httpx.AsyncClient
        self.client_patch = patch.object(router.httpx, 'AsyncClient', self.client)
        self.client_patch.start()
        self.handler = lambda request: httpx.Response(200, content=tokens(chunk('hello')))

    def tearDown(self):
        self.client_patch.stop()
        self.settings_patch.stop()
        router._cooldowns.clear()

    def client(self, **kwargs):
        def respond(request):
            self.calls.append(request.headers['Authorization'].removeprefix('Bearer '))
            self.assertEqual(json.loads(request.content)['model'], 'openrouter/free')
            return self.handler(request)
        return self.client_class(transport=httpx.MockTransport(respond), **kwargs)

    async def stream(self, **kwargs):
        return ''.join([t async for t in router.stream_chat([{'role': 'user', 'content': 'Hello'}], **kwargs)])

    async def test_daily_quota_switches_and_skips_until_reset(self):
        reset = int((time.time() + 3600) * 1000)
        def respond(request):
            if self.calls[-1] == 'first':
                return httpx.Response(429, json={'error': {'code': 429, 'metadata': {
                    'limit_source': 'openrouter_free_tier_daily', 'headers': {'X-RateLimit-Reset': str(reset)}}}})
            return httpx.Response(200, content=tokens({'choices': []}, chunk('backup'), chunk(' reply')))
        self.handler = respond
        self.assertEqual(await self.stream(), 'backup reply')
        self.assertEqual(self.calls, ['first', 'second'])
        self.assertAlmostEqual(router._cooldowns[router._fingerprint('first')][0], reset / 1000, delta=1)
        self.assertEqual(await self.stream(), 'backup reply')
        self.assertEqual(self.calls, ['first', 'second', 'second'])
        router._cooldowns[router._fingerprint('first')] = (time.time() - 1, 429)
        await self.stream()
        self.assertEqual(self.calls[-2:], ['first', 'second'])

    async def test_uses_third_key(self):
        self.handler = lambda r: httpx.Response(429, json={'error': {'code': 429}}) if self.calls[-1] != 'third' else httpx.Response(200, content=tokens(chunk('third reply')))
        self.assertEqual(await self.stream(), 'third reply')
        self.assertEqual(self.calls, ['first', 'second', 'third'])

    async def test_embedded_stream_error_switches_before_output(self):
        self.handler = lambda r: httpx.Response(200, content=tokens({'error': {'code': 429}})) if self.calls[-1] == 'first' else httpx.Response(200, content=tokens(chunk('backup')))
        self.assertEqual(await self.stream(), 'backup')
        self.assertEqual(self.calls, ['first', 'second'])

    async def test_partial_answer_never_mixes_with_backup(self):
        self.handler = lambda r: httpx.Response(200, content=tokens(chunk('partial'), {'error': {'code': 503}}))
        seen = []
        with self.assertRaises(httpx.HTTPStatusError):
            async for t in router.stream_chat([]):
                seen.append(t)
        self.assertEqual(seen, ['partial'])
        self.assertEqual(self.calls, ['first'])

    async def test_owner_private_key_does_not_use_shared_backups(self):
        self.handler = lambda r: httpx.Response(429, json={'error': {'code': 429}})
        with self.assertRaises(httpx.HTTPStatusError):
            await self.stream(api_key='owner-private')
        self.assertEqual(self.calls, ['owner-private'])

    async def test_resume_completion_uses_backup(self):
        expected = '{"name":"Example"}'
        self.handler = lambda r: httpx.Response(401, json={'error': {'code': 401}}) if self.calls[-1] == 'first' else httpx.Response(200, json={'choices': [{'message': {'content': expected}}]})
        self.assertEqual(await router.complete_chat([]), expected)
        self.assertEqual(self.calls, ['first', 'second'])

    async def test_network_failure_uses_backup(self):
        def respond(request):
            if self.calls[-1] == 'first':
                raise httpx.ConnectTimeout('offline', request=request)
            return httpx.Response(200, content=tokens(chunk('backup')))
        self.handler = respond
        self.assertEqual(await self.stream(), 'backup')

    async def test_empty_stream_uses_backup(self):
        self.handler = lambda r: httpx.Response(200, content=tokens()) if self.calls[-1] == 'first' else httpx.Response(200, content=tokens(chunk('backup')))
        self.assertEqual(await self.stream(), 'backup')

    async def test_all_quota_exhausted_returns_error_without_retrying_cooldowns(self):
        self.handler = lambda r: httpx.Response(429, json={'error': {'code': 429}})
        for _ in range(2):
            with self.assertRaises(httpx.HTTPStatusError) as error:
                await self.stream()
            self.assertEqual(error.exception.response.status_code, 429)
        self.assertEqual(self.calls, ['first', 'second', 'third'])

    async def test_bad_request_does_not_rotate(self):
        self.handler = lambda r: httpx.Response(400, json={'error': {'code': 400}})
        with self.assertRaises(httpx.HTTPStatusError):
            await self.stream()
        self.assertEqual(self.calls, ['first'])

    async def test_blank_and_duplicate_keys_ignored(self):
        self.settings.openrouter_api_key_2 = 'first'
        self.settings.openrouter_api_key_3 = '  '
        self.assertEqual(await self.stream(), 'hello')
        self.assertEqual(self.calls, ['first'])

    async def test_no_configured_key_fails_without_network(self):
        self.settings.openrouter_api_key = self.settings.openrouter_api_key_2 = self.settings.openrouter_api_key_3 = None
        with self.assertRaises(httpx.HTTPStatusError) as error:
            await self.stream()
        self.assertEqual(error.exception.response.status_code, 401)
        self.assertEqual(self.calls, [])

    async def test_plain_text_rate_limit_honors_retry_after(self):
        self.handler = lambda r: httpx.Response(429, text='rate limited', headers={'Retry-After': '120'}) if self.calls[-1] == 'first' else httpx.Response(200, content=tokens(chunk('backup')))
        self.assertEqual(await self.stream(), 'backup')
        until, status = router._cooldowns[router._fingerprint('first')]
        self.assertAlmostEqual(until - time.time(), 120, delta=1)
        self.assertEqual(status, 429)

    async def test_bedrock_completion_preserves_prompt_history_and_token_budget(self):
        self.settings.bedrock_model_id = 'nova-profile'
        messages = [
            {'role': 'system', 'content': 'Instructions'},
            {'role': 'user', 'content': 'Question'},
            {'role': 'assistant', 'content': 'Answer'},
            {'role': 'user', 'content': 'Follow-up'},
        ]
        with patch.object(router.bedrock, 'complete', return_value='Nova reply') as complete:
            self.assertEqual(await router.complete_chat(messages, max_tokens=5000), 'Nova reply')
        complete.assert_called_once_with('ap-southeast-2', {
            'modelId': 'nova-profile',
            'system': [{'text': 'Instructions'}],
            'messages': [{'role': m['role'], 'content': [{'text': m['content']}]} for m in messages[1:]],
            'inferenceConfig': {'temperature': 0.3, 'maxTokens': 4000},
        })
        self.assertEqual(self.calls, [])

    async def test_bedrock_stream_switches_only_before_output(self):
        self.settings.bedrock_model_id = 'nova-profile'

        async def failing_stream(region, payload):
            if self.calls:
                yield 'partial'
            raise RuntimeError('Bedrock unavailable')

        with patch.object(router.bedrock, 'stream', failing_stream):
            self.assertEqual(await self.stream(), 'hello')
            stream = router.stream_chat([{'role': 'user', 'content': 'Hello'}])
            self.assertEqual(await anext(stream), 'partial')
            with self.assertRaisesRegex(RuntimeError, 'Bedrock stream interrupted'):
                await anext(stream)
        self.assertEqual(self.calls, ['first'])

    async def test_bedrock_converse_stream_reads_text_and_closes_connection(self):
        self.settings.bedrock_model_id = 'nova-profile'
        client = MagicMock()
        client.__enter__.return_value = client
        events = MagicMock()
        events.__iter__.return_value = iter([
            {'contentBlockDelta': {'delta': {'reasoningContent': {'text': 'internal'}}}},
            {'contentBlockDelta': {'delta': {'text': 'Nova'}}},
            {'contentBlockDelta': {'delta': {'text': ' reply'}}},
            {'messageStop': {'stopReason': 'end_turn'}},
        ])
        client.converse_stream.return_value = {'stream': events}
        with patch.object(router.bedrock, '_client', return_value=client):
            self.assertEqual(await self.stream(), 'Nova reply')
        events.close.assert_called_once()
        client.__exit__.assert_called_once()
        self.assertEqual(self.calls, [])

    async def test_bedrock_completion_failure_falls_back_and_private_keys_bypass_bedrock(self):
        self.settings.bedrock_model_id = 'nova-profile'
        self.handler = lambda r: httpx.Response(200, json={'choices': [{'message': {'content': 'backup'}}]})
        with patch.object(router.bedrock, 'complete', side_effect=RuntimeError('Bedrock unavailable')) as complete:
            self.assertEqual(await router.complete_chat([]), 'backup')
            self.assertEqual(await router.complete_chat([], api_key='owner-private'), 'backup')
        self.assertEqual(complete.call_count, 1)
        self.assertEqual(self.calls, ['first', 'owner-private'])


if __name__ == '__main__':
    unittest.main()
