import io
import os
from contextlib import asynccontextmanager
from datetime import date, datetime, time
from collections import Counter
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel, Field
from PIL import Image
from .database import Base, engine, Session
from .models import Issue, Authority
from .seed import seed
from . import services
from .analytics import recurring_clusters

@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    with Session() as db:
        seed(db)
    yield

app = FastAPI(title="CivicEye API", lifespan=lifespan)

def public_issue(i):
    return {k:getattr(i,k) for k in ["id","title","category","city","locality","description","severity",
        "status","authority","department","latitude","longitude","demo","timeline"]} | {"reported":i.reported.isoformat()[:10]}

def authority_data(a):
    return {k:getattr(a,k) for k in ["city","name","website","portal","source","email","contact_type","phone","address","verified"]}

@app.get("/api/issues")
def issues(city: str = "", category: str = "", severity: str = "", status: str = "", start: str = "", end: str = "", q: str = ""):
    with Session() as db:
        query = db.query(Issue)
        for field, value in [(Issue.city,city),(Issue.category,category),(Issue.severity,severity),(Issue.status,status)]:
            if value: query = query.filter(field == value)
        if start:
            try: query = query.filter(Issue.reported >= datetime.combine(date.fromisoformat(start), time.min))
            except ValueError: raise HTTPException(400, "Invalid start date")
        if end:
            try: query = query.filter(Issue.reported <= datetime.combine(date.fromisoformat(end), time.max))
            except ValueError: raise HTTPException(400, "Invalid end date")
        if q:
            query = query.filter(Issue.title.contains(q) | Issue.id.contains(q) | Issue.locality.contains(q))
        return [public_issue(i) for i in query.order_by(Issue.reported.desc()).all()]

@app.get("/api/issues/{ident}")
def issue_detail(ident: str):
    with Session() as db:
        i = db.get(Issue, ident)
        if not i: raise HTTPException(404, "Issue not found")
        return public_issue(i)

@app.get("/api/authorities")
def authorities():
    with Session() as db:
        return [authority_data(a) for a in db.query(Authority).order_by(Authority.city).all()]

@app.get("/api/analytics")
def analytics():
    with Session() as db:
        items = db.query(Issue).all()
    statuses = Counter(i.status for i in items)
    cities = Counter(i.city for i in items)
    categories = Counter(i.category for i in items)
    months = Counter(i.reported.strftime("%Y-%m") for i in items)
    recurring = recurring_clusters(items)
    durations = []
    for i in items:
        if i.status == "Resolved":
            try:
                from datetime import datetime
                resolved = next(t for t in reversed(i.timeline) if t["status"] == "Resolved")
                durations.append((datetime.fromisoformat(resolved["date"]).date() - i.reported.date()).days)
            except (StopIteration, ValueError, KeyError): pass
    return {"total":len(items),"resolved":statuses["Resolved"],"in_progress":statuses["In Progress"],
        "pending":sum(statuses[s] for s in ["Reported","Submitted to Authority","Acknowledged","Reopened"]),
        "critical":sum(i.severity == "Critical" and i.status != "Resolved" for i in items),
        "resolution_rate":round(statuses["Resolved"] / len(items) * 100, 1) if items else 0,
        "average_resolution_days":round(sum(durations)/len(durations),1) if durations else None,
        "cities":[{"name":k,"count":v} for k,v in cities.most_common()],
        "categories":[{"name":k,"count":v} for k,v in categories.most_common()],
        "months":[{"name":k,"count":months[k]} for k in sorted(months)],"recurring":recurring}

@app.post("/api/analyze")
async def analyze(files: list[UploadFile] = File(...)):
    if not 1 <= len(files) <= 4: raise HTTPException(400, "Choose one to four images")
    images = []
    for file in files:
        data = await file.read(8 * 1024 * 1024 + 1)
        if len(data) > 8 * 1024 * 1024: raise HTTPException(400, "Images must be under 8 MB")
        try:
            with Image.open(io.BytesIO(data)) as image:
                mime = {"JPEG":"image/jpeg","PNG":"image/png","WEBP":"image/webp"}.get(image.format)
                if not mime: raise ValueError()
                image.thumbnail((1600,1600))
                output = io.BytesIO()
                image.convert("RGB").save(output, format="JPEG")
                images.append(("image/jpeg",output.getvalue()))
        except Exception:
            raise HTTPException(400, "Please use a JPG, PNG or WEBP image")
    return await services.analyze(images)

class Draft(BaseModel):
    authority: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    location: str = Field(min_length=1, max_length=300)
    description: str = Field(min_length=1, max_length=3000)
    severity: str = Field(max_length=20)
    date: str = Field(max_length=20)
    name: str = Field(default="", max_length=100)
    email: str = Field(default="", max_length=150)
    mobile: str = Field(default="", max_length=30)
    photos: str = Field(default="Attached separately", max_length=100)

@app.post("/api/letter")
async def generate_letter(draft: Draft):
    return await services.letter(draft.model_dump())

class SummaryRequest(BaseModel):
    pass

@app.post("/api/summary")
async def get_summary():
    data = analytics()
    if not data["recurring"]:
        return {"summary":"No repeated category and locality combinations are present in the current data.", "mode":"computed"}
    result = await services.summary({"recurring":data["recurring"],"cities":data["cities"]})
    return {"summary":result or "Repeated reports were found in the listed localities. Review the underlying reports before prioritizing inspections.",
            "mode":"live" if result else "computed"}

@app.get("/api/config")
def config():
    return {"categories":services.CATEGORIES,"departments":services.DEPARTMENTS,
            "ai_configured":bool(os.getenv("GEMINI_API_KEY")),
            "gemini_retry_attempts":services.GEMINI_RETRY_ATTEMPTS}
