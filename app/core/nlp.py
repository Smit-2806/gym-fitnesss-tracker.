"""
NLP categorisation using Google Gemini API.

Edge Case 2: User submits a raw note for a missed session →
  pass to Gemini → extract category + sub_category.
"""
import re
import logging

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# System prompt from the architecture blueprint
_SYSTEM_PROMPT = """
You are a categorisation engine for a gym attendance tracker.

Categorize the given reason for missing the gym into one of:
  - Physical
  - Logistical
  - Social/Lifestyle
  - Psychological

Also generate a concise 1-3 word sub_category.

Respond ONLY in this exact JSON format (no markdown fences):
{"category": "<Category>", "sub_category": "<Sub-Category>"}

Examples:
- "Activa wouldn't start"    → {"category": "Logistical",      "sub_category": "Transport Issue"}
- "Jammed thumb volleyball"  → {"category": "Physical",         "sub_category": "Injury"}
- "Late night open mic"      → {"category": "Social/Lifestyle", "sub_category": "Late Event"}
- "Fever and chills"         → {"category": "Physical",         "sub_category": "Sickness"}
- "Just didn't feel like it" → {"category": "Psychological",    "sub_category": "Low Motivation"}
"""


async def categorise_reason(raw_note: str) -> dict[str, str]:
    """
    Send raw_note to Gemini and return {"category": ..., "sub_category": ...}.
    Falls back to {"category": "Uncategorised", "sub_category": "Unknown"} on any error.
    """
    if not settings.gemini_api_key:
        logger.warning("GEMINI_API_KEY not set — skipping NLP categorisation.")
        return {"category": "Uncategorised", "sub_category": "Unknown"}

    try:
        import google.generativeai as genai  # lazy import — optional dependency
        import json

        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=_SYSTEM_PROMPT,
        )
        response = model.generate_content(raw_note)
        text = response.text.strip()

        # Strip accidental markdown fences
        text = re.sub(r"^```(?:json)?\n?", "", text)
        text = re.sub(r"\n?```$", "", text)

        result = json.loads(text)
        return {
            "category": result.get("category", "Uncategorised"),
            "sub_category": result.get("sub_category", "Unknown"),
        }
    except Exception as exc:
        logger.error("NLP categorisation failed: %s", exc)
        return {"category": "Uncategorised", "sub_category": "Unknown"}
