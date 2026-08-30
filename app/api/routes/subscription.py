"""
API Route: /api/subscription/
Enterprise-grade subscription and athlete enrollment management.
"""
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import sanitize_and_validate_athlete_id, subscription_rate_limiter
from app.database import get_db
from app.models import Subscription
from app.schemas.schemas import SubscriptionCreate, SubscriptionRead

router = APIRouter(prefix="/api/subscription", tags=["Subscription"])


@router.get("/check/{athlete_id}")
def check_athlete_id_availability(athlete_id: str, request: Request, db: Session = Depends(get_db)):
    """
    GET /api/subscription/check/{athlete_id}
    Real-time pre-flight availability and firewall validation check.
    """
    client_ip = request.client.host if request.client else "127.0.0.1"
    subscription_rate_limiter.check(client_ip)

    try:
        clean_id = sanitize_and_validate_athlete_id(athlete_id)
    except HTTPException as e:
        return {"available": False, "id": athlete_id, "reason": e.detail}

    existing = db.get(Subscription, clean_id)
    if existing:
        return {
            "available": False,
            "id": clean_id,
            "reason": f"Athlete ID '{clean_id}' is already registered.",
        }

    return {"available": True, "id": clean_id, "reason": None}


@router.post("/", response_model=SubscriptionRead, status_code=status.HTTP_201_CREATED)
def create_subscription(payload: SubscriptionCreate, request: Request, db: Session = Depends(get_db)):
    """
    POST /api/subscription/
    Initialize a new gym subscription tracking timeline with full security sanitization,
    duplicate prevention, and race-condition transaction handling.
    """
    client_ip = request.client.host if request.client else "127.0.0.1"
    subscription_rate_limiter.check(client_ip)

    # 1. Firewall input sanitization and security rule validation
    clean_id = sanitize_and_validate_athlete_id(payload.id)

    # 2. Duplicate existence check
    existing = db.get(Subscription, clean_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Athlete ID / Name '{clean_id}' already exists. Please choose a unique name.",
        )

    # 3. Date validation
    if payload.end_date <= payload.start_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="end_date must be after start_date.",
        )

    # 4. Atomic Database Insert with Integrity Protection
    data = payload.model_dump()
    data["id"] = clean_id
    subscription = Subscription(**data)
    db.add(subscription)
    try:
        db.commit()
        db.refresh(subscription)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Athlete ID / Name '{clean_id}' was just registered by another session.",
        )
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database transaction error: {str(exc)}",
        )

    return subscription


@router.get("/{subscription_id}", response_model=SubscriptionRead)
def get_subscription(subscription_id: str, db: Session = Depends(get_db)):
    """
    GET /api/subscription/{subscription_id}
    Fetch active subscription by normalized athlete ID.
    """
    clean_id = subscription_id.strip().lower()
    sub = db.get(Subscription, clean_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found.")
    return sub
