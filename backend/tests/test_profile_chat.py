import unittest
from io import BytesIO
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import Response
from PIL import Image

from app import chat_images, main
from app.documents import DocumentError


class ProfileActivityTests(unittest.IsolatedAsyncioTestCase):
    @patch("app.main.get_db")
    async def test_activity_is_scoped_to_owned_records(self, get_db):
        db = get_db.return_value
        db.chats.distinct = AsyncMock(return_value=["chat"])
        db.agents.distinct = AsyncMock(return_value=["agent"])
        day = main.now().date().isoformat()
        for collection in (db.messages, db.resume_history, db.agent_messages):
            rows = MagicMock()
            rows.__aiter__.return_value = [{"_id": day, "count": 2}]
            collection.aggregate = AsyncMock(return_value=rows)

        response = Response()
        data = await main.user_activity(response, {"_id": "alice"})
        self.assertIn("no-store", response.headers["cache-control"])
        owner = {"owner_id": "alice"}
        db.chats.distinct.assert_awaited_once_with("_id", owner)
        db.agents.distinct.assert_awaited_once_with("_id", owner)
        for collection, query in [
            (db.messages, {"chat_id": {"$in": ["chat"]}, "role": "user"}),
            (db.agent_messages, {"agent_id": {"$in": ["agent"]}, "role": "assistant", "human": {"$ne": True}}),
            (db.resume_history, owner),
        ]:
            self.assertEqual(collection.aggregate.await_args.args[0][0], {"$match": query})
        self.assertEqual(data, {"chats": 1, "saved_resumes": 2, "replies": 2, "daily": {day: 6}})


class ChatImageTests(unittest.TestCase):
    @patch("app.chat_images._client")
    def test_invalid_image_never_calls_model(self, client):
        with self.assertRaises(DocumentError):
            chat_images.read_chat_image("test.jpg", b"invalid")
        client.assert_not_called()

    @patch("app.chat_images._client")
    def test_image_to_document(self, client):
        source = BytesIO()
        Image.new("RGBA", (8, 8)).save(source, "PNG")
        client.return_value.converse.return_value = {"output": {"message": {"content": [{"text": "Example"}]}}}
        with patch.object(chat_images.settings, "bedrock_model_id", "test-model"):
            doc = chat_images.read_chat_image("test.png", source.getvalue())
        self.assertEqual(doc, {"text": "Example", "kind": "image", "pages": None})
