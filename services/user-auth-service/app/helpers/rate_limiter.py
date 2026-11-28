"""Sliding-window rate limiter protecting public auth endpoints."""

import time
from collections import deque

from fastapi import HTTPException, status

from app.core.config import settings


class RateLimiter:
    """In-memory sliding-window rate limiter keyed by bucket and client/account identifier."""

    def __init__(self) -> None:
        """Initialize empty request timestamp windows."""
        self._windows: dict[str, deque[float]] = {}

    def check(self, bucket: str, key: str) -> None:
        """Record an attempt and raise 429 Too Many Requests when the limit is exceeded."""
        now = time.monotonic()
        window_seconds = settings.AUTH_RATE_LIMIT_WINDOW_SECONDS
        max_attempts = settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS
        full_key = f"{bucket}:{key}"
        entries = self._windows.setdefault(full_key, deque())

        while entries and (now - entries[0]) > window_seconds:
            entries.popleft()

        if len(entries) >= max_attempts:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "code": "RATE_LIMITED",
                    "message": "Too many authentication requests, please retry later",
                },
            )
        entries.append(now)

    def reset(self) -> None:
        """Clear all recorded rate-limit windows."""
        self._windows.clear()


auth_rate_limiter = RateLimiter()
