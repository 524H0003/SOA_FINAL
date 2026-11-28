"""PaymentStatus enumeration matching payment-attempt-state.puml."""

from enum import StrEnum


class PaymentStatus(StrEnum):
    """Lifecycle states of a payment attempt and session settlement."""

    CREATED = "CREATED"
    PENDING = "PENDING"
    PENDING_CASH = "PENDING_CASH"
    PAYMENT_PENDING = "PAYMENT_PENDING"
    RECONCILING = "RECONCILING"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"
