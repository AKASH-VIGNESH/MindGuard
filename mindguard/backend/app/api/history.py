"""
Browsing history endpoints with pagination and daily score aggregation.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.session import BrowsingSession
from app.schemas.schemas import HistoryResponse

router = APIRouter()


@router.get("/history", response_model=HistoryResponse)
def get_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return paginated browsing history for the authenticated user."""
    query = (
        db.query(BrowsingSession)
        .filter(BrowsingSession.user_id == current_user.id)
        .order_by(BrowsingSession.created_at.desc())
    )
    total = query.count()
    sessions = query.offset((page - 1) * page_size).limit(page_size).all()

    return HistoryResponse(
        sessions=sessions,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/history/daily-scores")
def get_daily_scores(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return aggregated daily score totals for the last 30 days.
    Uses func.date() which works in both SQLite (dev) and PostgreSQL (prod),
    unlike cast(..., Date) which is PostgreSQL-only.
    """
    # func.date() extracts the date part from a datetime in both SQLite + PostgreSQL
    date_col = func.date(BrowsingSession.created_at).label("date")

    results = (
        db.query(
            date_col,
            func.sum(BrowsingSession.score_delta).label("daily_score"),
            func.count(BrowsingSession.id).label("session_count"),
        )
        .filter(BrowsingSession.user_id == current_user.id)
        .group_by(func.date(BrowsingSession.created_at))
        .order_by(func.date(BrowsingSession.created_at).desc())
        .limit(30)
        .all()
    )

    return [
        {"date": str(row.date), "score": row.daily_score, "sessions": row.session_count}
        for row in results
    ]