"""End-to-end mocked-DB tests for newly connected Zenoxi endpoints."""

import sys
import types
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

from bson import ObjectId
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Allow importing app.main cleanly even if optional local modules aren't initialized with DB
from app import admin as admin_mod
from app import agents as agents_mod
from app import auth as auth_mod
from app import main as main_mod


class _FakeInsertResult:
    def __init__(self, inserted_id):
        self.inserted_id = inserted_id


class _FakeDeleteResult:
    def __init__(self, deleted_count):
        self.deleted_count = deleted_count


class _FakeCursor:
    def __init__(self, docs):
        self._docs = list(docs)

    def sort(self, key, direction=1):
        self._docs.sort(key=lambda d: d.get(key) or datetime.min.replace(tzinfo=timezone.utc), reverse=(direction == -1))
        return self

    def limit(self, n):
        self._docs = self._docs[:n]
        return self

    def __aiter__(self):
        self._iter = iter(self._docs)
        return self

    async def __anext__(self):
        try:
            return next(self._iter)
        except StopIteration:
            raise StopAsyncIteration


class _FakeCollection:
    def __init__(self):
        self.docs: list[dict] = []

    def _match(self, doc, filt):
        for k, v in filt.items():
            if doc.get(k) != v:
                return False
        return True

    async def find_one(self, filt=None):
        filt = filt or {}
        for d in self.docs:
            if self._match(d, filt):
                return dict(d)
        return None

    def find(self, filt=None, projection=None):
        filt = filt or {}
        return _FakeCursor([dict(d) for d in self.docs if self._match(d, filt)])

    async def insert_one(self, doc):
        copy = dict(doc)
        copy.setdefault("_id", ObjectId())
        self.docs.append(copy)
        return _FakeInsertResult(copy["_id"])

    async def update_one(self, filt, update, upsert=False):
        for d in self.docs:
            if self._match(d, filt):
                if "$set" in update:
                    d.update(update["$set"])
                return
        if upsert:
            new_doc = dict(filt)
            new_doc.setdefault("_id", filt.get("_id") or ObjectId())
            if "$set" in update:
                new_doc.update(update["$set"])
            if "$setOnInsert" in update:
                new_doc.update(update["$setOnInsert"])
            self.docs.append(new_doc)

    async def find_one_and_update(self, filt, update, upsert=False, return_document=None):
        await self.update_one(filt, update, upsert=upsert)
        return await self.find_one(filt)

    async def delete_one(self, filt):
        for idx, d in enumerate(self.docs):
            if self._match(d, filt):
                self.docs.pop(idx)
                return _FakeDeleteResult(1)
        return _FakeDeleteResult(0)

    async def delete_many(self, filt):
        self.docs = [d for d in self.docs if not self._match(d, filt)]

    async def count_documents(self, filt=None):
        filt = filt or {}
        return sum(1 for d in self.docs if self._match(d, filt))


class _FakeDB:
    def __init__(self):
        self._cols: dict[str, _FakeCollection] = {}

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        return self._cols.setdefault(name, _FakeCollection())


class ConnectedEndpointsTests(unittest.TestCase):
    def setUp(self):
        self.fake_db = _FakeDB()
        self.user_id = ObjectId()
        self.user = {
            "_id": self.user_id,
            "email": "admin@zenoxi.ai",
            "name": "Zenoxi Admin",
        }
        main_mod.app.dependency_overrides[auth_mod.current_user] = lambda: self.user
        main_mod.app.dependency_overrides[admin_mod.admin_user] = lambda: self.user
        self.patches = [
            patch.object(main_mod, "get_db", return_value=self.fake_db),
            patch("app.model_configs.get_db", return_value=self.fake_db),
            patch.object(admin_mod, "get_db", return_value=self.fake_db),
            patch.object(agents_mod, "get_db", return_value=self.fake_db),
        ]
        for p in self.patches:
            p.start()
        self.client = TestClient(main_mod.app)

    def tearDown(self):
        for p in self.patches:
            p.stop()
        main_mod.app.dependency_overrides.clear()

    def test_model_keys_are_write_only_and_account_scoped(self):
        path = "/api/user/models"
        key = "test-only-key-for-account-one"
        with patch.object(main_mod.settings, "model_encryption_secret", "test" * 12):
            saved = self.client.put(path + "/chat", json={"provider": "openai", "model": "model", "apiKey": key})
            self.assertEqual(saved.status_code, 200)
            self.assertNotIn(key, saved.text)
            self.assertNotIn(key, str(self.fake_db.user_model_configs.docs))
            self.assertEqual(self.client.get(path).json(), [saved.json()])
            self.user["_id"] = ObjectId()
            self.assertEqual(self.client.get(path).json(), [])
            self.client.delete(path + "/chat")
            self.user["_id"] = self.user_id
            self.assertEqual(self.client.get(path).json(), [saved.json()])
            self.client.delete(path + "/chat")
            self.assertEqual(self.client.get(path).json(), [])

    def test_profile_and_team_invites_roundtrip(self):
        res = self.client.put(
            "/api/user/profile",
            json={
                "profile": {"name": "Anil", "role": "Builder", "timezone": "Asia/Kolkata"},
                "instructions": {"about": "Engineer"},
                "prefs": {"streamReplies": True},
            },
        )
        self.assertEqual(res.status_code, 200)
        got = self.client.get("/api/user/profile")
        self.assertEqual(got.status_code, 200)
        self.assertEqual(got.json()["profile"]["name"], "Anil")
        self.assertEqual(got.json()["prefs"]["streamReplies"], True)

        inv = self.client.post("/api/team/invites", json={"email": "Teammate@Example.com", "role": "Editor"})
        self.assertEqual(inv.status_code, 200)
        invite_id = inv.json()["id"]
        listed = self.client.get("/api/team/invites").json()
        self.assertEqual(len(listed), 1)
        self.assertEqual(listed[0]["email"], "teammate@example.com")

        deleted = self.client.delete(f"/api/team/invites/{invite_id}")
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(self.client.get("/api/team/invites").json(), [])

    def test_chat_patch_and_resume_history_and_cover_letter(self):
        chat_id = ObjectId()
        self.fake_db.chats.docs.append(
            {
                "_id": chat_id,
                "owner_id": self.user_id,
                "title": "Old Title",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc),
            }
        )
        patched = self.client.patch(
            f"/api/chats/{chat_id}",
            json={"title": "Pinned Research", "pinned": True, "tagged": True},
        )
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.json()["title"], "Pinned Research")
        self.assertTrue(patched.json()["pinned"])
        self.assertTrue(patched.json()["tagged"])

        saved = self.client.post(
            "/api/resume/history",
            json={"title": "Backend Engineer · ATS 92%", "target_role": "Backend Engineer", "score": 92, "resume": {"name": "Anil"}},
        )
        self.assertEqual(saved.status_code, 200)
        item_id = saved.json()["id"]
        hist = self.client.get("/api/resume/history").json()
        self.assertEqual(len(hist), 1)
        self.assertEqual(hist[0]["score"], 92)

        with patch("app.api_limits.hit_limit", return_value=False), patch.object(main_mod, "complete_chat", return_value="Dear Hiring Team,\n\nTest letter."):
            cl = self.client.post(
                "/api/resume/cover-letter",
                json={"resume": {"name": "Anil", "headline": "Backend Engineer"}, "job_description": "Build FastAPI services"},
            )
        self.assertEqual(cl.status_code, 200)
        self.assertIn("Dear Hiring Team", cl.json()["cover_letter"])

        self.client.delete(f"/api/resume/history/{item_id}")
        self.assertEqual(self.client.get("/api/resume/history").json(), [])

    def test_resume_history_save_reopen_update_and_owner_scope(self):
        original = {
            "title": "Full Stack Developer · ATS 78%", "target_role": "Full Stack Developer",
            "job_description": "Build APIs and web applications", "score": 78,
            "resume": {"name": "Anil", "template": "modern-blue", "summary": "First version"},
            "before": {"score": 42}, "after": {"score": 78},
        }
        saved = self.client.post("/api/resume/history", json=original)
        self.assertEqual(saved.status_code, 200)
        item_id = saved.json()["id"]

        reopened = self.client.get("/api/resume/history").json()
        self.assertEqual(len(reopened), 1)
        self.assertEqual(reopened[0]["resume"]["template"], "modern-blue")
        self.assertEqual(reopened[0]["target_role"], original["target_role"])
        self.assertEqual(reopened[0]["job_description"], original["job_description"])
        self.assertEqual(reopened[0]["after"]["score"], 78)

        # Saving the same resume/job pair updates the existing owned record.
        repeated = {**original, "title": "Full Stack Developer · ATS 80%", "score": 80}
        again = self.client.post("/api/resume/history", json=repeated)
        self.assertEqual(again.json()["id"], item_id)
        self.assertEqual(len(self.client.get("/api/resume/history").json()), 1)

        edited = {**repeated, "resume": {**repeated["resume"], "summary": "Updated version"}}
        updated = self.client.put(f"/api/resume/history/{item_id}", json=edited)
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(self.client.get("/api/resume/history").json()[0]["resume"]["summary"], "Updated version")

        owner = self.user
        self.user = {"_id": ObjectId(), "email": "other@example.com", "name": "Other"}
        self.assertEqual(self.client.get("/api/resume/history").json(), [])
        denied_update = self.client.put(f"/api/resume/history/{item_id}", json=edited)
        self.assertEqual(denied_update.status_code, 404)
        denied_delete = self.client.delete(f"/api/resume/history/{item_id}")
        self.assertEqual(denied_delete.status_code, 404)
        self.user = owner
        self.assertEqual(len(self.client.get("/api/resume/history").json()), 1)

        self.assertEqual(self.client.delete(f"/api/resume/history/{item_id}").status_code, 200)
        self.assertEqual(self.client.get("/api/resume/history").json(), [])

    def test_feedback_support_and_admin_console_endpoints(self):
        fb = self.client.post("/api/feedback", json={"category": "UI", "message": "Great workspace", "rating": 5})
        self.assertEqual(fb.status_code, 200)
        sup = self.client.post("/api/support", json={"subject": "Need SSO", "message": "Please help", "priority": "High"})
        self.assertEqual(sup.status_code, 200)

        tickets = self.client.get("/api/admin/tickets")
        self.assertEqual(tickets.status_code, 200)
        self.assertEqual(len(tickets.json()), 2)
        tid = tickets.json()[0]["id"]
        self.assertEqual(self.client.patch(f"/api/admin/tickets/{tid}", json={"status": "resolved"}).status_code, 200)

        self.assertEqual(self.client.put("/api/admin/flags", json={"flags": [{"key": "compare", "on": True}], "banner": "Maintenance"}).status_code, 200)
        self.assertEqual(self.client.get("/api/admin/flags").json()["banner"], "Maintenance")

        self.assertEqual(self.client.put("/api/admin/quotas", json={"limits": {"managedVisitorMsgs": 750}, "overrides": []}).status_code, 200)
        self.assertEqual(self.client.get("/api/admin/quotas").json()["limits"]["managedVisitorMsgs"], 750)

        self.assertEqual(self.client.put("/api/admin/models", json={"models": [{"id": "zenoxi-auto", "enabled": True}]}).status_code, 200)
        self.assertEqual(len(self.client.get("/api/admin/models").json()["models"]), 1)

        self.assertEqual(self.client.put("/api/admin/moderation", json={"flagged": [], "blocked_domains": ["spam.example"]}).status_code, 200)
        self.assertEqual(self.client.get("/api/admin/moderation").json()["blocked_domains"], ["spam.example"])

        self.assertEqual(self.client.get("/api/admin/compliance").status_code, 200)
        self.assertEqual(self.client.get("/api/admin/audit").status_code, 200)

    def test_clean_settings_persists_new_agent_fields(self):
        cleaned = agents_mod.clean_settings(
            {
                "prechat_lead_form": True,
                "booking_url": "https://cal.com/zenoxi",
                "sitemap_url": "https://zenoxi.ai/sitemap.xml",
                "sitemap_weekly": True,
                "auto_greet": False,
                "auto_language": True,
                "emails": {"webhook_url": "https://hooks.zenoxi.ai/lead"},
            },
            {},
        )
        self.assertTrue(cleaned["prechat_lead_form"])
        self.assertEqual(cleaned["booking_url"], "https://cal.com/zenoxi")
        self.assertEqual(cleaned["sitemap_url"], "https://zenoxi.ai/sitemap.xml")
        self.assertTrue(cleaned["sitemap_weekly"])
        self.assertFalse(cleaned["auto_greet"])
        self.assertTrue(cleaned["auto_language"])
        self.assertEqual(cleaned["emails"]["webhook_url"], "https://hooks.zenoxi.ai/lead")


if __name__ == "__main__":
    unittest.main()
