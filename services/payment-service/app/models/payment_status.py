"""Payment status enumeration."""

import enum


class PaymentStatus(enum.StrEnum):
    """Payment status enumeration."""

    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"
