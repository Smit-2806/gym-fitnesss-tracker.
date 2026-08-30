"""
Pydantic schemas for request/response validation.
Separated from ORM models to keep the data layer clean.
"""
import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# ─────────────────────────────────────────────────────────────────────────────
#  Subscription Schemas
# ─────────────────────────────────────────────────────────────────────────────
class SubscriptionCreate(BaseModel):
    id: str = Field(..., min_length=2, max_length=50, examples=["smit", "alex"])
    plan_duration: str = Field(..., examples=["1 Month", "3 Months", "6 Months"])
    start_date: datetime.date
    end_date: datetime.date
    cost_paid: Decimal = Field(..., gt=0, examples=[1500.00])


class SubscriptionRead(SubscriptionCreate):
    model_config = ConfigDict(from_attributes=True)
    id: str


# ─────────────────────────────────────────────────────────────────────────────
#  GymLog Schemas
# ─────────────────────────────────────────────────────────────────────────────
class AttendLogCreate(BaseModel):
    """Payload for POST /api/logs/attend/"""
    log_date: datetime.date
    check_in_time: datetime.time
    subscription_id: str


class MissLogCreate(BaseModel):
    """Payload for POST /api/logs/miss/ — triggers NLP pipeline."""
    log_date: datetime.date
    raw_user_note: str = Field(..., min_length=3, examples=["Fever and chills all day"])
    subscription_id: str | None = None


class LogUpdate(BaseModel):
    """Payload for PUT /api/logs/{date}/ — retrospective entry."""
    attended: bool | None = None
    check_in_time: datetime.time | None = None
    raw_user_note: str | None = None


class GymLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    log_date: datetime.date
    attended: bool
    check_in_time: datetime.time | None
    is_pending: bool
    subscription_id: str | None
    missed_reason: 'MissedReasonRead | None' = None


# ─────────────────────────────────────────────────────────────────────────────
#  MissedReason Schemas
# ─────────────────────────────────────────────────────────────────────────────
class MissedReasonRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    log_id: int
    raw_user_note: str
    category: str | None
    sub_category: str | None
    psychological_insight: str | None    # filled asynchronously by NLP engine
    recovery_mode_active: bool


# ─────────────────────────────────────────────────────────────────────────────
#  Dashboard / Inference Schemas
# ─────────────────────────────────────────────────────────────────────────────
class DashboardResponse(BaseModel):
    total_days_in_subscription: int
    days_attended: int
    days_missed: int
    attendance_rate_pct: float
    roi_utilisation_pct: float | None  # None when recovery_mode_active
    recovery_mode_active: bool
    current_streak: int
    behavioral_insights: list[str]
    timeline: list[GymLogRead]


# ─────────────────────────────────────────────────────────────────────────────
#  Multi-Model Chat Schemas
# ─────────────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    model: str | None = None
    messages: list[ChatMessage]
    temperature: float | None = 0.7


class ChatResponse(BaseModel):
    model: str
    reply: str
