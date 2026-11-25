"""HoldStatus definition."""

from __future__ import annotations


class HoldStatus(str):
    """Hold status enumeration."""

    ACTIVE = "active"
    PAYMENT_PENDING = "payment_pending"
    CONSUMED = "consumed"
    RELEASED = "released"
    EXPIRED = "expired"
