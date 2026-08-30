"""
API Route: /api/inferences/dashboard/
Returns compiled timeline, recovery mode, and behavioural insights.
"""
import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import GymLog, Subscription
from app.schemas.schemas import DashboardResponse, GymLogRead

router = APIRouter(prefix="/api/inferences", tags=["Inferences"])


@router.get("/dashboard/", response_model=DashboardResponse)
def get_dashboard(subscription_id: str, db: Session = Depends(get_db)):
    """
    GET /api/inferences/dashboard/?subscription_id=<id>
    Returns the full psychological dashboard payload.
    ROI is frozen (None) when recovery_mode_active = True.
    """
    clean_id = subscription_id.strip().lower()
    sub = db.get(Subscription, clean_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found.")

    logs = (
        db.query(GymLog)
        .filter(GymLog.subscription_id == clean_id)
        .order_by(GymLog.log_date)
        .all()
    )

    total_days = (sub.end_date - sub.start_date).days + 1
    days_attended = sum(1 for l in logs if l.attended)
    days_missed = sum(1 for l in logs if not l.attended and not l.is_pending)
    attendance_rate = (days_attended / total_days * 100) if total_days else 0.0

    # Recovery mode: True if the latest missed_reason has recovery_mode_active
    recovery_mode = any(
        l.missed_reason and l.missed_reason.recovery_mode_active for l in logs
    )

    roi = None if recovery_mode else (attendance_rate)

    # Current streak
    streak = 0
    for log in reversed(logs):
        if log.attended:
            streak += 1
        else:
            break

    # Simple behavioural insights
    insights: list[str] = []
    if attendance_rate >= 80:
        insights.append("Excellent consistency — you're in the top tier!")
    elif attendance_rate >= 50:
        insights.append("Good effort — push for 80%+ to maximise ROI.")
    else:
        insights.append("Attendance is below 50%. Let's identify the blockers.")

    category_counts: dict[str, int] = {}
    for log in logs:
        if log.missed_reason and log.missed_reason.category:
            cat = log.missed_reason.category
            category_counts[cat] = category_counts.get(cat, 0) + 1

    if category_counts:
        top_cat = max(category_counts, key=lambda k: category_counts[k])
        insights.append(f"Top missed reason category: {top_cat}.")

    return DashboardResponse(
        total_days_in_subscription=total_days,
        days_attended=days_attended,
        days_missed=days_missed,
        attendance_rate_pct=round(attendance_rate, 2),
        roi_utilisation_pct=round(roi, 2) if roi is not None else None,
        recovery_mode_active=recovery_mode,
        current_streak=streak,
        behavioral_insights=insights,
        timeline=[GymLogRead.model_validate(l) for l in logs],
    )


@router.get("/models/")
def get_available_models():
    """
    GET /api/inferences/models/
    Fetch all accessible models from OmniRoute gateway.
    """
    import httpx
    from app.core.config import get_settings
    cfg = get_settings()

    url = f"{cfg.llm_api_base.rstrip('/')}/models"
    headers = {"Authorization": f"Bearer {cfg.llm_api_key}"}
    try:
        resp = httpx.get(url, headers=headers, timeout=6.0)
        if resp.status_code == 200:
            data = resp.json()
            # Extract id and name
            models = []
            for m in data.get("data", []):
                models.append({
                    "id": m.get("id"),
                    "name": m.get("name") or m.get("id"),
                    "owner": m.get("owned_by", "omniroute"),
                })
            return {"models": models}
    except Exception as exc:
        pass

    # Safe fallback default models
    return {
        "models": [
            {"id": "tllm/gemini_2_5_pro", "name": "Gemini 2.5 Pro", "owner": "theoldllm"},
            {"id": "tllm/GPT_4o", "name": "GPT-4o", "owner": "theoldllm"},
            {"id": "tllm/CLAUDE_4_6_SONNET", "name": "Claude 4.6 Sonnet", "owner": "theoldllm"},
            {"id": "tllm/deepseek_v4", "name": "DeepSeek V4", "owner": "theoldllm"},
            {"id": "tllm/openrouter_deepseek_r1", "name": "DeepSeek R1", "owner": "theoldllm"},
        ]
    }


from app.schemas.schemas import ChatRequest, ChatResponse

@router.post("/chat/", response_model=ChatResponse)
def chat_with_model(payload: ChatRequest):
    """
    POST /api/inferences/chat/
    Send chat messages to any model connected in OmniRoute.
    """
    import httpx
    from app.core.config import get_settings
    cfg = get_settings()

    chosen_model = payload.model or cfg.llm_model or "tllm/gemini_2_5_pro"
    url = f"{cfg.llm_api_base.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {cfg.llm_api_key}",
        "Content-Type": "application/json",
    }

    system_msg = {
        "role": "system",
        "content": (
            "You are the Behavioral Gym & Mindset Coach in the Behavioral Mirror app. "
            "You help users identify psychological friction, build morning workout consistency, "
            "and protect their subscription value. Give high-impact, encouraging, direct advice."
        ),
    }
    messages = [system_msg] + [m.model_dump() for m in payload.messages]

    try:
        resp = httpx.post(
            url,
            headers=headers,
            json={
                "model": chosen_model,
                "messages": messages,
                "temperature": payload.temperature or 0.7,
            },
            timeout=25.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            reply = data["choices"][0]["message"]["content"]
            return ChatResponse(model=chosen_model, reply=reply)
        else:
            return ChatResponse(
                model=chosen_model,
                reply=f"OmniRoute error ({resp.status_code}): {resp.text}. Make sure provider is active in OmniRoute dashboard.",
            )
    except Exception as exc:
        return ChatResponse(
            model=chosen_model,
            reply=f"Could not reach OmniRoute gateway at {cfg.llm_api_base}. Details: {exc}",
        )

