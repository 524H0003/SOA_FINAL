"""PurchaseOrderStatus enum for UC-042 procurement lifecycle."""

from enum import StrEnum


class PurchaseOrderStatus(StrEnum):
    """Lifecycle states of a purchase order (UC-042)."""

    PENDING = "PENDING"
    RECEIVED = "RECEIVED"
    CANCELLED = "CANCELLED"
