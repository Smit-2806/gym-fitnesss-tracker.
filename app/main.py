"""
FastAPI application entry point.

Mounts all routers, registers lifespan hooks for the scheduler,
and exposes a /health endpoint.
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import subscription, logs, inferences
from app.core.scheduler import start_scheduler, stop_scheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
)


# ── Lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start the APScheduler on startup and shut it down gracefully."""
    start_scheduler()
    yield
    stop_scheduler()


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Gym Tracker Psychological Dashboard API",
    description=(
        "Backend for the Gym Tracker Psychological Dashboard. "
        "Tracks gym attendance, runs NLP categorisation on missed sessions, "
        "and surfaces behavioural insights + subscription ROI."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(subscription.router)
app.include_router(logs.router)
app.include_router(inferences.router)


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "gym-tracker-api"}
# Reload trigger

