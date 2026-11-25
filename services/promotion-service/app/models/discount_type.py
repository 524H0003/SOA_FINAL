"""DiscountType definition."""

from __future__ import annotations

import enum


class DiscountType(enum.StrEnum):
    """Discount type enumeration."""

    PERCENTAGE = "percentage"
    FIXED_AMOUNT = "fixed_amount"
