"""
MindGuard Backend - FastAPI Application Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import auth, content, scores, history
from app.core.database import engine, Base
from app.core.config import settings

# Create all database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="LexiSentry API",
    description="AI-powered web content classifier and digital wellbeing tracker",
    version="1.0.0",
)

# CORS configuration - restrict in production to your actual domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(content.router, prefix="/api", tags=["Content Analysis"])
app.include_router(scores.router, prefix="/api", tags=["Scores"])
app.include_router(history.router, prefix="/api", tags=["History"])


@app.get("/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}
