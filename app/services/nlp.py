"""
NLP Context Engine Service — Phase 2.

Architecture:
  - Uses the `google-genai` SDK with `response_schema=CategorizedReason`
    to guarantee structured JSON output that maps directly to PostgreSQL.
  - `analyze_and_log_miss()` is designed to run as a FastAPI BackgroundTask.
    It creates its own SQLAlchemy session (safe — avoids using a closed
    request-scoped session after the HTTP response has been sent).
  - The Sickness State Machine (Edge Case 3) lives here, not in the router,
    keeping the API layer thin and the business logic centralized.
"""
import logging
import os
from datetime import date, timedelta

from google import genai
from google.genai import types
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import GymLog, MissedReason
from app.schemas.nlp import CategorizedReason

logger = logging.getLogger(__name__)

# ── System prompt: shapes Gemini's analysis framing ──────────────────────────
_SYSTEM_PROMPT = (
    "You are a behavioral analysis engine for a gym attendance tracker. "
    "Analyze the given reason for missing a 6 AM gym session and categorize it precisely. "
    "Base your psychological_insight on how this specific pattern affects long-term gym consistency. "
    "Be direct and non-judgmental — the insight is shown to the user in their dashboard."
)

# ── Lazy-initialized singleton client ─────────────────────────────────────────
_client: "genai.Client | None" = None


def _get_client() -> "genai.Client":
    """Return (or create) a singleton Gemini client."""
    global _client
    if _client is None:
        api_key = os.environ.get("GEMINI_API_KEY", "")
        if not api_key:
            raise RuntimeError(
                "GEMINI_API_KEY environment variable is not set. "
                "Add it to your .env file before using the NLP engine."
            )
        _client = genai.Client(api_key=api_key)
    return _client


# ── Public entry point (called by BackgroundTask) ─────────────────────────────

def analyze_and_log_miss(log_id: int, raw_note: str, log_date: date) -> None:
    """
    Full NLP pipeline for a missed gym session.  Runs as a background task
    so the HTTP response to the client is never blocked by Gemini latency.

    Steps:
      1. Call Gemini with structured output → CategorizedReason
      2. Evaluate the Sickness State Machine (Edge Case 3)
      3. Persist a MissedReason row in PostgreSQL
      4. If recovery mode triggered, back-fill the previous 2 days
    """
    db: Session = SessionLocal()          # ← fresh session, not request-scoped
    try:
        # Step 1 — Structured NLP ──────────────────────────────────────────────
        analysis = _call_gemini(raw_note)
        logger.info(
            "NLP result for log_id=%d: category=%r sub=%r",
            log_id, analysis.category, analysis.sub_category,
        )

        # Step 2 — Sickness State Machine ─────────────────────────────────────
        recovery_mode = _evaluate_recovery_mode(db, log_date, analysis)

        # Step 3 — Write MissedReason to PostgreSQL ───────────────────────────
        db_reason = MissedReason(
            log_id=log_id,
            raw_user_note=raw_note,
            category=analysis.category,
            sub_category=analysis.sub_category,
            psychological_insight=analysis.psychological_insight,
            recovery_mode_active=recovery_mode,
        )
        db.add(db_reason)
        db.commit()
        logger.info(
            "MissedReason persisted for log_id=%d (recovery_mode=%s)",
            log_id, recovery_mode,
        )

        # Step 4 — Propagate recovery mode to previous streak days ────────────
        if recovery_mode:
            _trigger_recovery_state_adjustments(db, log_date)

    except Exception as exc:
        logger.error("analyze_and_log_miss failed for log_id=%d: %s", log_id, exc, exc_info=True)
        db.rollback()
    finally:
        db.close()


# ── Internal helpers ──────────────────────────────────────────────────────────

def _call_gemini(raw_note: str) -> CategorizedReason:
    """
    Call OmniRoute or Gemini gateway with structured output.
    Returns CategorizedReason.
    """
    import json
    import httpx
    from app.core.config import get_settings
    
    cfg = get_settings()

    # 1. Try OmniRoute Gateway (OpenAI-compatible)
    if cfg.llm_api_base and cfg.llm_api_key:
        try:
            url = f"{cfg.llm_api_base.rstrip('/')}/chat/completions"
            headers = {
                "Authorization": f"Bearer {cfg.llm_api_key}",
                "Content-Type": "application/json",
            }
            json_schema_prompt = (
                f"{_SYSTEM_PROMPT}\n\n"
                f'Analyze this reason for missing gym: "{raw_note}"\n'
                f"You MUST respond ONLY with valid JSON in this exact structure without markdown backticks:\n"
                f'{{"category": "Physical"|"Logistical"|"Social/Lifestyle"|"Psychological", '
                f'"sub_category": "<short specific trigger like Sickness, Fatigue, Alarm Overslept, Work Overtime, Low Motivation>", '
                f'"psychological_insight": "<1-2 sentence constructive psychological reflection>"}}'
            )
            payload = {
                "model": cfg.llm_model or "tllm/gemini_2_5_pro",
                "messages": [
                    {"role": "system", "content": _SYSTEM_PROMPT},
                    {"role": "user", "content": json_schema_prompt},
                ],
                "temperature": 0.2,
            }
            resp = httpx.post(url, headers=headers, json=payload, timeout=12.0)
            if resp.status_code == 200:
                data = resp.json()
                content = data["choices"][0]["message"]["content"].strip()
                # strip potential markdown codeblocks
                if content.startswith("```json"):
                    content = content[7:]
                if content.startswith("```"):
                    content = content[3:]
                if content.endswith("```"):
                    content = content[:-3]
                parsed = json.loads(content.strip())
                return CategorizedReason.model_validate(parsed)
            else:
                logger.warning("OmniRoute request returned %s: %s", resp.status_code, resp.text)
        except Exception as omni_err:
            logger.warning("OmniRoute gateway call failed: %s, falling back to direct GenAI", omni_err)

    # 2. Try direct Google GenAI SDK if GEMINI_API_KEY is present
    try:
        client = _get_client()
        prompt = (
            f'Analyze this raw reason written by a user explaining why they missed '
            f'their 6 AM gym session:\n"{raw_note}"\n'
            f'Categorize it cleanly based on the provided structural definitions.'
        )
        response = client.models.generate_content(
            model="gemini-2.5-pro",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=CategorizedReason,
                temperature=0.1,
            ),
        )
        return CategorizedReason.model_validate_json(response.text)

    except Exception as exc:
        logger.error("LLM structured output call failed: %s", exc)
        # Fallback heuristic parser so session is still categorized cleanly
        lower = raw_note.lower()
        if any(w in lower for w in ["sick", "fever", "pain", "injury", "hurt", "headache", "cold"]):
            cat, sub = "Physical", "Sickness"
        elif any(w in lower for w in ["work", "meeting", "boss", "travel", "commute", "car", "traffic"]):
            cat, sub = "Logistical", "Work Overtime"
        elif any(w in lower for w in ["party", "friend", "family", "dinner", "drinks", "wedding"]):
            cat, sub = "Social/Lifestyle", "Social Event"
        else:
            cat, sub = "Psychological", "Low Energy / Motivation"

        return CategorizedReason(
            category=cat,
            sub_category=sub,
            psychological_insight=(
                f"Friction analyzed ({sub}). Staying aware of this blocker helps protect future morning momentum."
            ),
        )


def _evaluate_recovery_mode(
    db: Session, log_date: date, analysis: CategorizedReason
) -> bool:
    """
    Edge Case 3 — Sickness State Machine.

    Returns True only when ALL THREE conditions hold:
      - Today's category is Physical → Sickness
      - Yesterday's MissedReason also has 'Sickness' in sub_category
      - The day before yesterday's MissedReason also has 'Sickness'
    """
    if not (analysis.category == "Physical" and "Sickness" in analysis.sub_category):
        return False

    for days_back in (1, 2):
        past_date = log_date - timedelta(days=days_back)
        past_reason: MissedReason | None = (
            db.query(MissedReason)
            .join(GymLog, MissedReason.log_id == GymLog.id)
            .filter(GymLog.log_date == past_date)
            .first()
        )
        if past_reason is None or "Sickness" not in (past_reason.sub_category or ""):
            return False          # streak broken — no recovery mode

    logger.warning(
        "3-day sickness streak detected ending on %s — activating Recovery Mode.", log_date
    )
    return True


def _trigger_recovery_state_adjustments(db: Session, target_date: date) -> None:
    """
    Back-fills `recovery_mode_active = True` on the previous 2 days of the
    sickness streak so the dashboard freezes ROI for all 3 days consistently.
    """
    for days_back in (1, 2):
        past_date = target_date - timedelta(days=days_back)
        past_reason: MissedReason | None = (
            db.query(MissedReason)
            .join(GymLog, MissedReason.log_id == GymLog.id)
            .filter(GymLog.log_date == past_date)
            .first()
        )
        if past_reason and not past_reason.recovery_mode_active:
            past_reason.recovery_mode_active = True
            logger.info(
                "Back-filled recovery_mode_active=True for MissedReason on %s", past_date
            )

    db.commit()
    logger.info(
        "Recovery Mode fully activated — ROI calculations frozen from %s.", target_date
    )
