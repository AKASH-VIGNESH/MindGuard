"""
Groq API integration for content classification.
Uses structured prompt engineering to return JSON classification results.
"""
import json
import logging
from typing import Optional
import httpx
from app.core.config import settings
from app.schemas.schemas import ClassificationResult

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = """You are a content classification AI for a digital wellbeing application.

Classify the following webpage content into exactly ONE of these three categories:
- Educational: Content that teaches, informs, or helps the user learn something valuable (news, tutorials, Wikipedia, research, documentation, online courses)
- Entertainment: Content primarily for leisure or fun (social media, videos, gaming, memes, sports) that is NOT harmful
- Toxic: Content that is harmful, hateful, illegal, promotes violence, contains adult content, misinformation, or is otherwise damaging to the user

You MUST respond with ONLY valid JSON in this exact format, no markdown, no explanation outside JSON:
{
  "category": "Educational" | "Entertainment" | "Toxic",
  "confidence": <integer 0-100>,
  "reason": "<one sentence explaining your classification>"
}"""


async def classify_content(
    url: str,
    content: str,
    page_title: Optional[str] = None,
) -> ClassificationResult:
    """
    Send webpage content to Groq API for classification.
    Returns a structured ClassificationResult.
    """
    if not settings.GROQ_API_KEY:
        logger.warning("GROQ_API_KEY not set — returning mock classification")
        return _mock_classification(content)

    # Truncate content to avoid token limits
    truncated_content = content[:3000]
    title_str = f"Page Title: {page_title}\n" if page_title else ""

    user_message = (
        f"URL: {url}\n"
        f"{title_str}"
        f"Content:\n{truncated_content}"
    )

    payload = {
        "model": settings.GROQ_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        "temperature": 0.1,  # Low temperature for consistent classification
        "max_tokens": 200,
        "response_format": {"type": "json_object"},
    }

    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(GROQ_API_URL, json=payload, headers=headers)
            response.raise_for_status()

        data = response.json()
        raw_text = data["choices"][0]["message"]["content"]
        parsed = json.loads(raw_text)

        # Normalize category casing
        category = parsed.get("category", "Entertainment").strip().capitalize()
        if category not in ("Educational", "Entertainment", "Toxic"):
            category = "Entertainment"

        return ClassificationResult(
            category=category,
            confidence=float(parsed.get("confidence", 70)),
            reason=parsed.get("reason", "Content classified by AI."),
        )

    except httpx.HTTPStatusError as e:
        logger.error(f"Groq API HTTP error: {e.response.status_code} — {e.response.text}")
        raise
    except (json.JSONDecodeError, KeyError) as e:
        logger.error(f"Failed to parse Groq response: {e}")
        return _mock_classification(content)
    except Exception as e:
        logger.error(f"Unexpected error calling Groq API: {e}")
        raise


def _mock_classification(content: str) -> ClassificationResult:
    """
    Fallback mock classification used when GROQ_API_KEY is missing.
    Provides a simple keyword-based heuristic.
    """
    content_lower = content.lower()
    toxic_keywords = ["hate", "kill", "violence", "adult", "xxx", "illegal"]
    edu_keywords = ["learn", "tutorial", "course", "study", "research", "science", "history", "documentation"]

    if any(kw in content_lower for kw in toxic_keywords):
        return ClassificationResult(category="Toxic", confidence=75, reason="Mock: detected potentially harmful keywords.")
    elif any(kw in content_lower for kw in edu_keywords):
        return ClassificationResult(category="Educational", confidence=72, reason="Mock: detected educational keywords.")
    else:
        return ClassificationResult(category="Entertainment", confidence=68, reason="Mock: defaulted to entertainment.")
