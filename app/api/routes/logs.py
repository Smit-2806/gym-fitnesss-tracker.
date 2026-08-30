"""
API Routes: /api/logs/
Handles attend, miss, and retrospective update operations.

Architecture note on /miss/:
  The endpoint follows a two-phase write pattern for low-latency UI:
    Phase 1 (sync, <5 ms)  — Write GymLog to PostgreSQL, return HTTP 201.
    Phase 2 (async, ~1-3 s) — FastAPI BackgroundTask calls analyze_and_log_miss()
                               which runs Gemini NLP + Sickness State Machine and
                               writes the MissedReason row after the response is sent.
"""
import datetime
import logging

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database import get_db
from app.models import GymLog, MissedReason
from app.schemas.schemas import AttendLogCreate, GymLogRead, LogUpdate, MissLogCreate
from app.services.nlp import analyze_and_log_miss

router = APIRouter(prefix="/api/logs", tags=["Gym Logs"])
logger = logging.getLogger(__name__)
settings = get_settings()


# ── Helpers ──────────────────────────────────────────────────────────────────

def _get_log_by_date(date: datetime.date, db: Session) -> GymLog | None:
    return db.query(GymLog).filter(GymLog.log_date == date).first()


def _recalculate_inferences(log_date: str) -> None:
    """
    Background task triggered on retrospective update (Edge Case 5).
    Heavy computation runs AFTER the 200 OK has been returned to the client.
    TODO: implement weekly ROI and insight recalculation in Phase 3.
    """
    logger.info("Background: Recalculating weekly inferences for date %s", log_date)


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/attend/", response_model=GymLogRead, status_code=status.HTTP_201_CREATED)
def log_attend(payload: AttendLogCreate, db: Session = Depends(get_db)):
    """
    POST /api/logs/attend/
    Log a successful session.
    Validates check-in time falls within the 06:00–08:00 window (Edge Case 4).
    """
    window_start = datetime.time(settings.checkin_window_start_hour, 0)
    window_end   = datetime.time(settings.checkin_window_end_hour, 0)

    if not (window_start <= payload.check_in_time <= window_end):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Check-in time must be between "
                f"{window_start.strftime('%H:%M')} and {window_end.strftime('%H:%M')}."
            ),
        )

    existing = _get_log_by_date(payload.log_date, db)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A log for {payload.log_date} already exists.",
        )

    log = GymLog(
        log_date=payload.log_date,
        attended=True,
        check_in_time=payload.check_in_time,
        is_pending=False,
        subscription_id=payload.subscription_id,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.post("/miss/", response_model=GymLogRead, status_code=status.HTTP_201_CREATED)
def log_miss(
    payload: MissLogCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """
    POST /api/logs/miss/

    Two-phase write pattern for < 5 ms UI latency:
      Phase 1 — Instantly persist GymLog, return HTTP 201 to client.
      Phase 2 — BackgroundTask runs NLP categorisation + Sickness State Machine
                 and writes the MissedReason row asynchronously.

    Handles Edge Cases 2 (NLP), 3 (Sickness State Machine), and the
    auto-created pending log from Edge Case 1 (8:15 AM cutoff).
    """
    existing = _get_log_by_date(payload.log_date, db)

    if existing and not existing.is_pending:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A non-pending log for {payload.log_date} already exists.",
        )

    # ── Phase 1: Fast write — GymLog only ────────────────────────────────────
    if existing:
        # Resolve the scheduler-created pending log (Edge Case 1)
        log = existing
        log.is_pending = False
        log.subscription_id = payload.subscription_id or log.subscription_id
    else:
        log = GymLog(
            log_date=payload.log_date,
            attended=False,
            is_pending=False,
            subscription_id=payload.subscription_id,
        )
        db.add(log)

    db.commit()
    db.refresh(log)

    # ── Phase 2: Background — NLP + State Machine + MissedReason write ────────
    # analyze_and_log_miss() owns its own DB session — safe after response sent.
    background_tasks.add_task(
        analyze_and_log_miss,
        log_id=log.id,
        raw_note=payload.raw_user_note,
        log_date=payload.log_date,
    )

    return log


@router.put("/{date}/", response_model=GymLogRead)
def retrospective_update(
    date: datetime.date,
    payload: LogUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """
    PUT /api/logs/{date}/

    Retrospective entry (Edge Case 5):
      1. Update GymLog in the database immediately.
      2. Return HTTP 200 to the client (< 5 ms UI latency).
      3. Fire BackgroundTask for NLP (if a note is supplied) and
         weekly inference recalculation.
    """
    log = _get_log_by_date(date, db)
    if not log:
        raise HTTPException(status_code=404, detail=f"No log found for {date}.")

    if payload.attended is not None:
        log.attended = payload.attended
    if payload.check_in_time is not None:
        log.check_in_time = payload.check_in_time
    log.is_pending = False

    db.commit()
    db.refresh(log)

    # ── Background: re-run NLP if a new note was provided ────────────────────
    if payload.raw_user_note and not log.attended:
        # If a MissedReason already exists, delete it so analyze_and_log_miss
        # can write a fresh one (avoids violating the unique log_id constraint).
        existing_reason = (
            db.query(MissedReason).filter(MissedReason.log_id == log.id).first()
        )
        if existing_reason:
            db.delete(existing_reason)
            db.commit()

        background_tasks.add_task(
            analyze_and_log_miss,
            log_id=log.id,
            raw_note=payload.raw_user_note,
            log_date=date,
        )

    # ── Background: recalculate weekly inferences ─────────────────────────────
    background_tasks.add_task(_recalculate_inferences, str(date))

    return log
