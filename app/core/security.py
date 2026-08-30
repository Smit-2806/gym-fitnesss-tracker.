"""
Security & Input Firewall Module
Implements enterprise-grade sanitization, rate-limiting, and validation
for athlete usernames and subscriptions.
"""
import re
import time
import unicodedata
from collections import defaultdict
from fastapi import HTTPException, Request, status

# ── 1. Strict Regex Pattern ──────────────────────────────────────────────────
# 3 to 40 chars, lowercase alphanumeric, hyphens and underscores allowed in middle only.
# No path traversal, no special characters, no unicode homoglyph injection.
ATHLETE_ID_REGEX = re.compile(r"^[a-z0-9]([a-z0-9_-]{1,38}[a-z0-9])?$")

# ── 2. Reserved Names & System Keyword Firewall ──────────────────────────────
RESERVED_NAMES = {
    "admin",
    "administrator",
    "root",
    "system",
    "api",
    "dashboard",
    "inferences",
    "logs",
    "subscription",
    "subscriptions",
    "user",
    "users",
    "null",
    "undefined",
    "none",
    "login",
    "logout",
    "register",
    "auth",
    "health",
    "metrics",
    "status",
    "static",
    "public",
    "favicon",
    "robots",
    "webhook",
    "support",
    "moderator",
    "mod",
    "help",
    "test",
    "demo",
    "graphql",
    "openapi",
    "docs",
    "redoc",
}

# ── 3. Disallowed Substrings / XSS / SQLi Probes ─────────────────────────────
DANGEROUS_PATTERNS = ["--", "__", "-_", "_-", "..", "/", "\\", "%", "<", ">", ";", "'", "\"", "\x00"]


def sanitize_and_validate_athlete_id(raw_id: str) -> str:
    """
    Firewall validation pipeline for Athlete User IDs.
    Returns normalized clean string or raises HTTP 422 with clear rationale.
    """
    if not raw_id or not isinstance(raw_id, str):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Athlete ID is required and must be a string.",
        )

    # 1. Unicode NFKC Normalization + Trim + Lowercase
    normalized = unicodedata.normalize("NFKC", raw_id).strip().lower()

    # 2. Length check (3 to 40 characters)
    if len(normalized) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Athlete ID must be at least 3 characters long.",
        )
    if len(normalized) > 40:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Athlete ID cannot exceed 40 characters.",
        )

    # 3. Dangerous Pattern / Traversal Probes Check
    for pattern in DANGEROUS_PATTERNS:
        if pattern in normalized:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Athlete ID contains illegal pattern or sequence: '{pattern}'",
            )

    # 4. Strict Whitelist Regex Verification
    if not ATHLETE_ID_REGEX.match(normalized):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Athlete ID must contain only lowercase letters, numbers, hyphens, or underscores (cannot start or end with symbols).",
        )

    # 5. Reserved System Keywords Blacklist
    if normalized in RESERVED_NAMES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"'{normalized}' is a reserved system identifier. Please choose another username.",
        )

    return normalized


# ── 4. In-Memory Anti-Spam & Rate Limiter ────────────────────────────────────
class RateLimiter:
    """Token-bucket rate limiter per IP address to prevent brute-force / spam."""
    def __init__(self, max_requests: int = 15, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.records = defaultdict(list)

    def check(self, ip: str) -> None:
        now = time.time()
        # Clean older requests outside window
        self.records[ip] = [t for t in self.records[ip] if now - t < self.window_seconds]
        if len(self.records[ip]) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please wait a moment before trying again.",
            )
        self.records[ip].append(now)


subscription_rate_limiter = RateLimiter(max_requests=20, window_seconds=60)
