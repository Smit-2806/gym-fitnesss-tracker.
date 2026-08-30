"""
Structured Data Contract for the NLP Context Engine.

This Pydantic model is passed directly as `response_schema` to the Gemini
API, which guarantees the LLM returns valid JSON that maps 1:1 to our
PostgreSQL `missed_reasons` table columns.

Using `Literal` for `category` forces the model into one of the four
allowed macro-categories — no hallucinated values can pass through.
"""
from typing import Literal

from pydantic import BaseModel, Field


class CategorizedReason(BaseModel):
    """Structured NLP output returned by Gemini for a missed gym session."""

    category: Literal["Physical", "Logistical", "Social/Lifestyle", "Psychological"] = Field(
        description="The high-level macro category of the excuse."
    )
    sub_category: str = Field(
        description=(
            "A concise 1-3 word specific sub-category. "
            "Examples: 'Transport Issue', 'Injury', 'Late Event', 'Sickness', 'Low Motivation'."
        )
    )
    psychological_insight: str = Field(
        description=(
            "A direct, non-judgmental one-sentence inference reflecting how this "
            "specific choice or circumstance affects the user's long-term gym routine."
        )
    )
