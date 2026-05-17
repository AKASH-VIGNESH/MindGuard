"""
BrowsingSession and Score database models.
"""
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class BrowsingSession(Base):
    """Stores each analyzed webpage visit."""
    __tablename__ = "browsing_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    url = Column(String, nullable=False)
    page_title = Column(String, nullable=True)
    category = Column(String, nullable=False)          # educational | entertainment | toxic
    confidence = Column(Float, nullable=False)          # 0-100
    reason = Column(Text, nullable=True)                # AI explanation
    time_spent_seconds = Column(Integer, default=0)     # duration on page
    score_delta = Column(Integer, default=0)            # points gained/lost this session
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="sessions")


class Score(Base):
    """Cumulative score totals per user."""
    __tablename__ = "scores"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    total_score = Column(Integer, default=0)
    educational_count = Column(Integer, default=0)
    entertainment_count = Column(Integer, default=0)
    toxic_count = Column(Integer, default=0)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())

    user = relationship("User", back_populates="score_record")
