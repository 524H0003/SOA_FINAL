"""PromotionType definition."""

import enum


class PromotionType(enum.StrEnum):
    """Promotion type enumeration (legacy)."""

    PERCENTAGE = "percentage"
    FIXED_AMOUNT = "fixed_amount"
