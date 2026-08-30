"""
SQLAlchemy ORM Models — exactly as defined in the architecture blueprint.

Tables:
  - subscriptions
  - gym_logs
  - missed_reasons
"""
import datetime
from decimal import Decimal

import uuid

from sqlalchemy import (
    Boolean,
    Date,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


# ─────────────────────────────────────────────────────────────────────────────
#  subscriptions
# ─────────────────────────────────────────────────────────────────────────────
class Subscription(Base):
    """Tracks a single gym subscription window.

    A subscription defines the active billing period (start_date → end_date)
    and its cost, which is used to calculate ROI utilisation metrics.
    """

    __tablename__ = "subscriptions"

    id: Mapped[str] = mapped_column(String(100), primary_key=True, index=True)
    plan_duration: Mapped[str] = mapped_column(String(50), nullable=False)
    start_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    end_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    cost_paid: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    # ── relationships ────────────────────────────────────────────────────────
    gym_logs: Mapped[list["GymLog"]] = relationship(
        "GymLog",
        back_populates="subscription",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return (
            f"<Subscription id={self.id} plan={self.plan_duration!r} "
            f"{self.start_date} → {self.end_date}>"
        )


# ─────────────────────────────────────────────────────────────────────────────
#  gym_logs
# ─────────────────────────────────────────────────────────────────────────────
class GymLog(Base):
    """One log entry per calendar day.

    The UNIQUE constraint on `log_date` ensures only a single record
    is ever stored per day (enforcement of "manual tracking as sole source
    of truth" — Edge Case 4).

    `is_pending = True` indicates an auto-created missed log that is
    waiting for the user to supply a reason (Edge Case 1 — 8:15 AM cutoff).
    """

    __tablename__ = "gym_logs"
    __table_args__ = (
        UniqueConstraint("log_date", name="uq_gym_logs_log_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    log_date: Mapped[datetime.date] = mapped_column(Date, nullable=False, unique=True, index=True)
    attended: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    check_in_time: Mapped[datetime.time | None] = mapped_column(Time, nullable=True)
    is_pending: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # ── foreign key ─────────────────────────────────────────────────────────
    subscription_id: Mapped[str | None] = mapped_column(
        String(100),
        ForeignKey("subscriptions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # ── relationships ────────────────────────────────────────────────────────
    subscription: Mapped["Subscription | None"] = relationship(
        "Subscription",
        back_populates="gym_logs",
    )
    missed_reason: Mapped["MissedReason | None"] = relationship(
        "MissedReason",
        back_populates="gym_log",
        cascade="all, delete-orphan",
        uselist=False,          # one-to-one
    )

    def __repr__(self) -> str:
        status = "✓" if self.attended else ("⏳" if self.is_pending else "✗")
        return f"<GymLog {self.log_date} [{status}]>"


# ─────────────────────────────────────────────────────────────────────────────
#  missed_reasons
# ─────────────────────────────────────────────────────────────────────────────
class MissedReason(Base):
    """Stores the NLP-categorised reason for a missed gym session.

    `raw_user_note` is the verbatim text the user typed.
    `category`, `sub_category`, and `psychological_insight` are filled by
    the Gemini NLP pipeline (Edge Case 2 — NLP Raw Note Categorisation).
    These columns are written asynchronously by a FastAPI BackgroundTask
    after the HTTP 201 response is already sent to the client.

    `recovery_mode_active` is set to True by the Sickness State Machine
    (Edge Case 3) when three consecutive Sickness-tagged days are detected.
    While True, subscription ROI calculations are paused.
    """

    __tablename__ = "missed_reasons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # ── foreign key ─────────────────────────────────────────────────────────
    log_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("gym_logs.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,            # enforces 1-to-1 with gym_logs
        index=True,
    )

    # ── NLP fields ──────────────────────────────────────────────────────────
    raw_user_note: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    sub_category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    psychological_insight: Mapped[str | None] = mapped_column(Text, nullable=True)

    # ── state machine flag ──────────────────────────────────────────────────
    recovery_mode_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )

    # ── relationships ────────────────────────────────────────────────────────
    gym_log: Mapped["GymLog"] = relationship(
        "GymLog",
        back_populates="missed_reason",
    )

    def __repr__(self) -> str:
        return (
            f"<MissedReason log_id={self.log_id} "
            f"category={self.category!r} recovery={self.recovery_mode_active}>"
        )
