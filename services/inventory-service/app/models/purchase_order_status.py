"""PurchaseOrderStatus enum for UC-043 procurement lifecycle."""

from enum import StrEnum


class PurchaseOrderStatus(StrEnum):
    """Lifecycle states of a purchase order (UC-043)."""

    PENDING = "PENDING"
    RECEIVED = "RECEIVED"
    CANCELLED = "CANCELLED"
