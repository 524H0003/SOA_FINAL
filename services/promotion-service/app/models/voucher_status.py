"""VoucherStatus definition."""

from __future__ import annotations

import enum


class VoucherStatus(enum.StrEnum):
    """Voucher status enumeration."""

    ACTIVE = "active"
    INACTIVE = "inactive"
    EXHAUSTED = "exhausted"
    EXPIRED = "expired"
