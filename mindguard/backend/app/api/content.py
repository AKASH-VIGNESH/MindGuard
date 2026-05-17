"""
Content analysis endpoint — core of the extension functionality.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.session import BrowsingSession, Score
from app.schemas.schemas import AnalyzeRequest, AnalyzeResponse
from app.services.groq_service import classify_content
from app.services.scoring_service import calculate_score_delta, upsert_user_score

router = APIRouter()


@router.post("/analyze-content", response_model=AnalyzeResponse)
async def analyze_content(
    payload: AnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Receive webpage content from the Chrome extension,
    classify it with Groq AI, calculate score delta, and persist results.
    """
    # 1. Classify content via Groq
    try:
        classification = await classify_content(
            url=payload.url,
            content=payload.content,
            page_title=payload.page_title,
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI classification failed: {str(e)}")

    # 2. Calculate score impact
    score_delta = calculate_score_delta(classification, payload.time_spent_seconds)

    # 3. Persist browsing session
    session = BrowsingSession(
        user_id=current_user.id,
        url=payload.url,
        page_title=payload.page_title,
        category=classification.category,
        confidence=classification.confidence,
        reason=classification.reason,
        time_spent_seconds=payload.time_spent_seconds,
        score_delta=score_delta,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    # 4. Update cumulative user score
    updated_score = upsert_user_score(db, current_user.id, classification, score_delta)

    return AnalyzeResponse(
        classification=classification,
        score_delta=score_delta,
        total_score=updated_score.total_score,
        session_id=session.id,
    )
