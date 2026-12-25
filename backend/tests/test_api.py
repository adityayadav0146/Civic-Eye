import os
import tempfile
import unittest
import json
from pathlib import Path
from io import BytesIO
from unittest.mock import AsyncMock, MagicMock, patch

import httpx

temp = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(temp.name) / "test.db").replace("\\", "/")
os.environ["GEMINI_API_KEY"] = ""
from fastapi.testclient import TestClient
from PIL import Image
from app import services
from app.main import app

class PublicFlows(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.client.__enter__()

    def tearDown(self):
        self.client.__exit__(None, None, None)

    def test_dashboard_and_filters(self):
        self.assertEqual(len(self.client.get("/api/issues").json()), 5)
        self.assertEqual(len(self.client.get("/api/issues?city=Noida").json()), 1)
        self.assertEqual(len(self.client.get("/api/issues?start=2026-12-20&end=2026-12-22").json()), 3)
        self.assertEqual(self.client.get("/api/issues/CE-1005").json()["status"], "In Progress")
        self.assertEqual(self.client.get("/api/issues/missing").status_code, 404)

    def test_statistics_and_directory(self):
        stats = self.client.get("/api/analytics").json()
        self.assertEqual((stats["total"],stats["resolved"],stats["critical"]), (5,1,1))
        self.assertEqual(stats["recurring"], [])
        self.assertEqual(len(self.client.get("/api/authorities").json()), 5)
        self.assertEqual(self.client.post("/api/summary").json()["mode"], "computed")

    def test_api_config_exposes_backend_retry_version(self):
        config = self.client.get("/api/config").json()
        self.assertEqual(config["gemini_retry_attempts"], services.GEMINI_RETRY_ATTEMPTS)

    def test_analysis_and_draft(self):
        image = BytesIO()
        Image.new("RGB", (40, 40), "blue").save(image, "PNG")
        result = self.client.post("/api/analyze", files=[("files", ("test.png", image.getvalue(), "image/png"))])
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["mode"], "demo")
        self.assertIn("GEMINI_API_KEY is missing", result.json()["ai_error"])
        draft = self.client.post("/api/letter", json={"authority":"Noida Authority","category":"Water Leakage",
            "location":"Sector 62, Noida","description":"Visible water accumulation","severity":"High","date":"2026-12-23"})
        self.assertIn("Sector 62", draft.json()["letter"])
        self.assertEqual(draft.json()["mode"], "template")

class GeminiTimeoutHandling(unittest.IsolatedAsyncioTestCase):
    async def test_read_timeout_is_reported_without_external_request(self):
        client = AsyncMock()
        client.post.side_effect = httpx.ReadTimeout("timed out")
        context = AsyncMock()
        context.__aenter__.return_value = client
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}), \
             patch("app.services.httpx.AsyncClient", return_value=context):
            result, error = await services.gemini([], "test")
        self.assertIsNone(result)
        self.assertIn("90 seconds", error)

class GeminiTransientFailureHandling(unittest.IsolatedAsyncioTestCase):
    async def test_retries_503_and_returns_success(self):
        expected = {"result":"ok"}
        unavailable = httpx.Response(503, request=httpx.Request("POST", "https://example.test"))
        success = httpx.Response(
            200,
            json={"candidates":[{"content":{"parts":[{"text":json.dumps(expected)}]}}]},
            request=httpx.Request("POST", "https://example.test")
        )
        client = AsyncMock()
        client.post.side_effect = [unavailable, success]
        context = AsyncMock()
        context.__aenter__.return_value = client
        with patch.dict(os.environ, {"GEMINI_API_KEY":"test-key"}), \
             patch("app.services.httpx.AsyncClient", return_value=context), \
             patch("app.services.asyncio.sleep", new_callable=AsyncMock):
            result, error = await services.gemini([], "test")
        self.assertEqual(result, expected)
        self.assertIsNone(error)
        self.assertEqual(client.post.await_count, 2)

    async def test_reports_503_after_bounded_retries(self):
        unavailable = httpx.Response(503, request=httpx.Request("POST", "https://example.test"))
        client = AsyncMock()
        client.post.return_value = unavailable
        context = AsyncMock()
        context.__aenter__.return_value = client
        with patch.dict(os.environ, {"GEMINI_API_KEY":"test-key"}), \
             patch("app.services.httpx.AsyncClient", return_value=context), \
             patch("app.services.asyncio.sleep", new_callable=AsyncMock):
            result, error = await services.gemini([], "test")
        self.assertIsNone(result)
        self.assertIn(f"after {services.GEMINI_RETRY_ATTEMPTS} attempts (HTTP 503)", error)
        self.assertEqual(client.post.await_count, services.GEMINI_RETRY_ATTEMPTS)

class GeminiSchemaHandling(unittest.IsolatedAsyncioTestCase):
    async def test_analysis_requests_and_accepts_schema_constrained_object(self):
        expected = {
            "detected_issue":"Road damage",
            "category":"Road Damage",
            "description":"A pothole is visible.",
            "severity":"Medium",
            "confidence":0.8,
            "recommended_department":"Engineering / Roads Department",
            "suggested_action":"Request a road inspection."
        }
        response = MagicMock()
        response.json.return_value = {
            "candidates":[{"content":{"parts":[{"text":json.dumps(expected)}]}}]
        }
        client = AsyncMock()
        client.post.return_value = response
        context = AsyncMock()
        context.__aenter__.return_value = client
        with patch.dict(os.environ, {"GEMINI_API_KEY":"test-key"}), \
             patch("app.services.httpx.AsyncClient", return_value=context):
            result = await services.analyze([("image/jpeg", b"image")])
        request = client.post.call_args.kwargs["json"]
        self.assertEqual(request["generationConfig"]["responseJsonSchema"], services.ANALYSIS_SCHEMA)
        self.assertEqual(result["mode"], "live")
        self.assertEqual(result["category"], "Road Damage")

if __name__ == "__main__":
    unittest.main()
