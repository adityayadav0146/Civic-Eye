from datetime import datetime, timezone
from sqlalchemy import String, Text, Float, Boolean, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column
from .database import Base

class Issue(Base):
    __tablename__ = "issues"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(160))
    category: Mapped[str] = mapped_column(String(80))
    city: Mapped[str] = mapped_column(String(80))
    locality: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(40))
    authority: Mapped[str] = mapped_column(String(160))
    department: Mapped[str] = mapped_column(String(100))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    reported: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    demo: Mapped[bool] = mapped_column(Boolean, default=True)
    timeline: Mapped[list] = mapped_column(JSON, default=list)

class Authority(Base):
    __tablename__ = "authorities"
    city: Mapped[str] = mapped_column(String(80), primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    website: Mapped[str] = mapped_column(String(250))
    portal: Mapped[str] = mapped_column(String(250), default="")
    source: Mapped[str] = mapped_column(String(250))
    email: Mapped[str] = mapped_column(String(150), default="")
    contact_type: Mapped[str] = mapped_column(String(80), default="Not verified")
    phone: Mapped[str] = mapped_column(String(80), default="")
    address: Mapped[str] = mapped_column(String(250), default="")
    verified: Mapped[str] = mapped_column(String(20), default="")
