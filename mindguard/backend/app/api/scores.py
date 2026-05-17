"""
Score endpoint — returns the user's current cumulative score.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.session import Score
from app.schemas.schemas import ScoreOut

router = APIRouter()


@router.get("/user-score", response_model=ScoreOut)
def get_user_score(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the current user's cumulative score and category breakdown."""
    score = db.query(Score).filter(Score.user_id == current_user.id).first()
    if not score:
        # Return zeroed score if user hasn't analyzed anything yet
        return ScoreOut(
            total_score=0,
            educational_count=0,
            entertainment_count=0,
            toxic_count=0,
            updated_at=None,
        )
    return score
