import asyncio
import base64
import json
import os
import random
import httpx

CATEGORIES = ["Garbage", "Road Damage", "Water Leakage", "Drainage", "Streetlight", "Waterlogging", "Footpath", "Public Property", "Other"]
DEPARTMENTS = {"Garbage":"Sanitation Department", "Road Damage":"Engineering / Roads Department",
    "Water Leakage":"Water Supply Department", "Drainage":"Drainage / Sewerage Department",
    "Streetlight":"Electrical / Streetlight Department", "Waterlogging":"Drainage / Sewerage Department",
    "Footpath":"Engineering / Roads Department", "Public Property":"Engineering Department", "Other":"Civic Services Department"}

ANALYSIS_SCHEMA = {
    "type":"object",
    "properties":{
        "detected_issue":{"type":"string"},
        "category":{"type":"string","enum":CATEGORIES},
        "description":{"type":"string"},
        "severity":{"type":"string","enum":["Low","Medium","High","Critical"]},
        "confidence":{"type":"number"},
        "recommended_department":{"type":"string"},
        "suggested_action":{"type":"string"}
    },
    "required":["detected_issue","category","description","severity","confidence",
                "recommended_department","suggested_action"]
}
LETTER_SCHEMA = {"type":"object","properties":{"letter":{"type":"string"}},"required":["letter"]}
SUMMARY_SCHEMA = {"type":"object","properties":{"summary":{"type":"string"}},"required":["summary"]}
GEMINI_RETRY_ATTEMPTS = 3

async def gemini(parts, instruction, response_schema=None):
    key = os.getenv("GEMINI_API_KEY", "")
    if not key:
        return None, "GEMINI_API_KEY is missing from the backend environment."
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    try:
        timeout = httpx.Timeout(connect=15, read=90, write=60, pool=10)
        generation_config = {"responseMimeType":"application/json","maxOutputTokens":512}
        if response_schema:
            generation_config["responseJsonSchema"] = response_schema
        async with httpx.AsyncClient(timeout=timeout) as client:
            for attempt in range(GEMINI_RETRY_ATTEMPTS):
                try:
                    response = await client.post(
                        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                        headers={"x-goog-api-key": key},
                        json={"contents":[{"parts":[{"text":instruction}, *parts]}],
                              "generationConfig":generation_config})
                    response.raise_for_status()
                    result = json.loads(response.json()["candidates"][0]["content"]["parts"][0]["text"])
                    if isinstance(result, str):
                        result = json.loads(result)
                    if not isinstance(result, dict):
                        return None, "Gemini returned an unexpected response."
                    return result, None
                except httpx.HTTPStatusError as exc:
                    status = exc.response.status_code
                    if status in {500, 502, 503, 504} and attempt < GEMINI_RETRY_ATTEMPTS - 1:
                        await asyncio.sleep((2 ** attempt) + random.uniform(0, 0.25))
                        continue
                    if status in (401, 403):
                        return None, f"Gemini rejected the API key or project permissions (HTTP {status})."
                    if status == 404:
                        return None, f"Gemini could not find the configured model (HTTP {status})."
                    if status == 429:
                        return None, "Gemini quota or rate limit reached (HTTP 429)."
                    if status in {500, 502, 503, 504}:
                        return None, f"Gemini is temporarily unavailable after {GEMINI_RETRY_ATTEMPTS} attempts (HTTP {status})."
                    return None, f"Gemini API request failed (HTTP {status})."
    except httpx.ReadTimeout:
        return None, "Gemini did not respond within 90 seconds (read timeout)."
    except httpx.TimeoutException as exc:
        return None, f"Gemini request timed out ({type(exc).__name__})."
    except httpx.RequestError as exc:
        return None, f"Could not connect to Gemini ({type(exc).__name__})."
    except (ValueError, KeyError, IndexError, TypeError):
        return None, "Gemini returned an unreadable or incomplete response."

async def analyze(images):
    parts = [{"inlineData":{"mimeType":mime, "data":base64.b64encode(data).decode()}} for mime, data in images]
    result, error = await gemini(parts, "Analyze only visible civic infrastructure problems. Do not infer location, cause, or identity. Return JSON with detected_issue, category (one of " + ", ".join(CATEGORIES) + "), description, severity (Low/Medium/High/Critical), confidence (0 to 1), recommended_department, suggested_action. If unclear use Other and low confidence.", ANALYSIS_SCHEMA)
    if isinstance(result, dict) and all(k in result for k in ["detected_issue","category","description","severity","confidence","recommended_department","suggested_action"]):
        if result["category"] not in CATEGORIES: result["category"] = "Other"
        if result["severity"] not in ["Low","Medium","High","Critical"]: result["severity"] = "Medium"
        return {**result, "mode":"live"}
    fallback = {"detected_issue":"Civic issue requiring review", "category":"Other",
        "description":"Please describe the issue visible in your photograph.",
        "severity":"Medium", "confidence":0, "recommended_department":DEPARTMENTS["Other"],
        "suggested_action":"Confirm the category and request an inspection.", "mode":"demo"}
    fallback["ai_error"] = error or "Gemini response omitted required analysis fields."
    return fallback

async def letter(data):
    result, _ = await gemini([{"text":json.dumps(data)}], "Write a formal civic complaint letter for Indian municipal authorities using only supplied facts. Return JSON with a single string field letter. Include authority, subject, location, date, severity, photo reference, inspection request and contact information only if supplied.", LETTER_SCHEMA)
    if isinstance(result, dict) and isinstance(result.get("letter"), str):
        return {"letter":result["letter"], "mode":"live"}
    text = (f"To\n{data['authority']}\n\nSubject: Request for inspection of {data['category']}\n\n"
        f"Dear Sir/Madam,\n\nI wish to report the following civic issue at {data['location']}.\n\n"
        f"{data['description']}\n\nDate of reporting: {data['date']}\nSuggested severity: {data['severity']}\n"
        f"Photographs: {data.get('photos', 'Attached separately')}\n\n"
        "I request that the responsible department inspect the location and take appropriate action.\n\nYours faithfully,\n"
        f"{data.get('name') or 'Concerned citizen'}"
        + (f"\nEmail: {data['email']}" if data.get("email") else "")
        + (f"\nMobile: {data['mobile']}" if data.get("mobile") else ""))
    return {"letter":text, "mode":"template"}

async def summary(aggregates):
    result, _ = await gemini([{"text":json.dumps(aggregates)}], "Summarize these aggregate civic statistics in JSON with a string summary. Only describe recurring problems when count is at least two. Do not invent facts.", SUMMARY_SCHEMA)
    return result.get("summary") if isinstance(result, dict) and isinstance(result.get("summary"), str) else None
