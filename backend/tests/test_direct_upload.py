import unittest
from types import SimpleNamespace
from unittest.mock import patch

from starlette.requests import Request

from app import api_limits


class DirectUploadTests(unittest.TestCase):
    def request(self, path, *, method="POST", peer="127.0.0.1", authorized=True):
        headers = [
            (b"x-real-ip", b"192.0.2.23"),
            (b"content-type", b"multipart/form-data; boundary=example"),
        ]
        if authorized:
            headers.append((b"authorization", b"Bearer example"))
        return Request({"type": "http", "path": path, "method": method, "headers": headers, "client": (peer, 8000)})

    def test_upload_exception_is_limited_to_expected_lb_peer_and_routes(self):
        with patch.object(api_limits, "settings", SimpleNamespace(allow_direct_uploads=True)):
            self.assertEqual(api_limits.direct_upload_ip(self.request("/api/resume/analyze")), "192.0.2.23")
            self.assertEqual(api_limits.direct_upload_ip(self.request("/api/resume/roles")), "192.0.2.23")
            self.assertIsNone(api_limits.direct_upload_ip(self.request("/api/resume/analyze", peer="192.0.2.1")))
            self.assertIsNone(api_limits.direct_upload_ip(self.request("/api/resume/analyze", authorized=False)))
            self.assertIsNone(api_limits.direct_upload_ip(self.request("/api/resume/analyze", method="GET")))
            self.assertIsNone(api_limits.direct_upload_ip(self.request("/api/chats/123/messages")))

    def test_direct_upload_is_disabled_by_default(self):
        with patch.object(api_limits, "settings", SimpleNamespace(allow_direct_uploads=False)):
            self.assertIsNone(api_limits.direct_upload_ip(self.request("/api/resume/analyze")))
