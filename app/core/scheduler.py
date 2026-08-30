"""
APScheduler-based cron job — Edge Case 1: 8:15 AM Hard Cutoff.

Runs daily at 08:15. If no gym_log exists for today, automatically
creates a missed entry with is_pending = True so the dashboard
prompts the user for a reason.
"""
import datetime
import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database import SessionLocal
from app.models import GymLog

logger = logging.getLogger(__name__)
settings = get_settings()

scheduler = AsyncIOScheduler()


def _auto_create_pending_miss():
    """Create a pending missed log for today if none exists."""
    today = datetime.date.today()
    db: Session = SessionLocal()
    try:
        existing = db.query(GymLog).filter(GymLog.log_date == today).first()
        if existing:
            logger.info("Scheduler: Log already exists for %s — no action.", today)
            return

        logger.info("Scheduler: No log for %s — creating pending missed entry.", today)
        pending = GymLog(
            log_date=today,
            attended=False,
            is_pending=True,
        )
        db.add(pending)
        db.commit()
    except Exception as exc:
        logger.error("Scheduler error: %s", exc)
        db.rollback()
    finally:
        db.close()


def start_scheduler():
    scheduler.add_job(
        _auto_create_pending_miss,
        trigger="cron",
        hour=settings.cutoff_hour,
        minute=settings.cutoff_minute,
        id="daily_cutoff",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started — daily cutoff at %02d:%02d.",
        settings.cutoff_hour,
        settings.cutoff_minute,
    )


def stop_scheduler():
    scheduler.shutdown(wait=False)
