"""
Scoring service — calculates point deltas and updates cumulative user scores.
"""
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.session import Score
from app.schemas.schemas import ClassificationResult


def calculate_score_delta(
    classification: ClassificationResult,
    time_spent_seconds: int,
) -> int:
    """
    Determine how many points to award or deduct based on:
    - Content category
    - Time spent (entertainment penalty for long sessions)
    """
    category = classification.category.lower()

    if category == "educational":
        return settings.SCORE_EDUCATIONAL

    elif category == "entertainment":
        base = settings.SCORE_ENTERTAINMENT
        if time_spent_seconds >= settings.ENTERTAINMENT_LONG_DURATION_SECONDS:
            # Long entertainment session subtracts instead
            return settings.SCORE_ENTERTAINMENT_LONG_DURATION
        return base

    elif category == "toxic":
        return settings.SCORE_TOXIC

    return 0


def upsert_user_score(
    db: Session,
    user_id: int,
    classification: ClassificationResult,
    score_delta: int,
) -> Score:
    """
    Create or update the cumulative Score record for a user.
    Returns the updated Score object.
    """
    score = db.query(Score).filter(Score.user_id == user_id).first()

    if not score:
        score = Score(
            user_id=user_id,
            total_score=0,
            educational_count=0,
            entertainment_count=0,
            toxic_count=0
        )
        db.add(score)

    score.total_score += score_delta

    # Update category counters
    category = classification.category.lower()
    if category == "educational":
        score.educational_count = (score.educational_count or 0) + 1
    elif category == "entertainment":
        score.entertainment_count = (score.entertainment_count or 0) + 1
    elif category == "toxic":
        score.toxic_count = (score.toxic_count or 0) + 1

    db.commit()
    db.refresh(score)
    return score
