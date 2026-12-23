import base64
import json
import os
import httpx

CATEGORIES = ["Garbage", "Road Damage", "Water Leakage", "Drainage", "Streetlight", "Waterlogging", "Footpath", "Public Property", "Other"]
DEPARTMENTS = {"Garbage":"Sanitation Department", "Road Damage":"Engineering / Roads Department",
    "Water Leakage":"Water Supply Department", "Drainage":"Drainage / Sewerage Department",
    "Streetlight":"Electrical / Streetlight Department", "Waterlogging":"Drainage / Sewerage Department",
    "Footpath":"Engineering / Roads Department", "Public Property":"Engineering Department", "Other":"Civic Services Department"}

async def gemini(parts, instruction):
    key = os.getenv("GEMINI_API_KEY", "")
    if not key:
        return None
    model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    try:
        async with httpx.AsyncClient(timeout=40) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                headers={"x-goog-api-key": key},
                json={"contents":[{"parts":[{"text":instruction}, *parts]}],
                      "generationConfig":{"responseMimeType":"application/json"}})
            response.raise_for_status()
            return json.loads(response.json()["candidates"][0]["content"]["parts"][0]["text"])
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        return None

async def analyze(images):
    parts = [{"inlineData":{"mimeType":mime, "data":base64.b64encode(data).decode()}} for mime, data in images]
    result = await gemini(parts, "Analyze only visible civic infrastructure problems. Do not infer location, cause, or identity. Return JSON with detected_issue, category (one of " + ", ".join(CATEGORIES) + "), description, severity (Low/Medium/High/Critical), confidence (0 to 1), recommended_department, suggested_action. If unclear use Other and low confidence.")
    if isinstance(result, dict) and all(k in result for k in ["detected_issue","category","description","severity","confidence","recommended_department","suggested_action"]):
        if result["category"] not in CATEGORIES: result["category"] = "Other"
        if result["severity"] not in ["Low","Medium","High","Critical"]: result["severity"] = "Medium"
        return {**result, "mode":"live"}
    return {"detected_issue":"Civic issue requiring review", "category":"Other",
        "description":"Please describe the issue visible in your photograph.",
        "severity":"Medium", "confidence":0, "recommended_department":DEPARTMENTS["Other"],
        "suggested_action":"Confirm the category and request an inspection.", "mode":"demo"}

async def letter(data):
    result = await gemini([{"text":json.dumps(data)}], "Write a formal civic complaint letter for Indian municipal authorities using only supplied facts. Return JSON with a single string field letter. Include authority, subject, location, date, severity, photo reference, inspection request and contact information only if supplied.")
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
    result = await gemini([{"text":json.dumps(aggregates)}], "Summarize these aggregate civic statistics in JSON with a string summary. Only describe recurring problems when count is at least two. Do not invent facts.")
    return result.get("summary") if isinstance(result, dict) and isinstance(result.get("summary"), str) else None
