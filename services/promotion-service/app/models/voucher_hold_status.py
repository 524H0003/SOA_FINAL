"""VoucherHoldStatus definition."""

from __future__ import annotations

import enum


class VoucherHoldStatus(enum.StrEnum):
    """Voucher hold status enumeration."""

    ACTIVE = "active"
    PAYMENT_PENDING = "payment_pending"
    CONSUMED = "consumed"
    RELEASED = "released"
    EXPIRED = "expired"
