"""DiscountType enumeration for Promotion campaigns and vouchers."""

from enum import StrEnum


class DiscountType(StrEnum):
    """Supported promotion discount calculation modes."""

    PERCENT = "PERCENT"
    FIXED_AMOUNT = "FIXED_AMOUNT"
