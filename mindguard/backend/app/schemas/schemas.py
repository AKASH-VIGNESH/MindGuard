"""
Pydantic schemas for request/response validation.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# ─── Auth ───────────────────────────────────────────────
class UserRegister(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    username: str


class UserOut(BaseModel):
    id: int
    email: str
    username: str
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Content Analysis ───────────────────────────────────
class AnalyzeRequest(BaseModel):
    url: str
    page_title: Optional[str] = None
    content: str = Field(..., min_length=10, max_length=10000)
    time_spent_seconds: int = Field(default=0, ge=0)


class ClassificationResult(BaseModel):
    category: str       # educational | entertainment | toxic
    confidence: float   # 0-100
    reason: str


class AnalyzeResponse(BaseModel):
    classification: ClassificationResult
    score_delta: int
    total_score: int
    session_id: int


# ─── Score ──────────────────────────────────────────────
class ScoreOut(BaseModel):
    total_score: int
    educational_count: int
    entertainment_count: int
    toxic_count: int
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# ─── History ────────────────────────────────────────────
class SessionOut(BaseModel):
    id: int
    url: str
    page_title: Optional[str]
    category: str
    confidence: float
    reason: Optional[str]
    time_spent_seconds: int
    score_delta: int
    created_at: datetime

    class Config:
        from_attributes = True


class HistoryResponse(BaseModel):
    sessions: List[SessionOut]
    total: int
    page: int
    page_size: int
