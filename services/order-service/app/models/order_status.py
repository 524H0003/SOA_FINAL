"""OrderStatus enum matching order-state.puml lifecycle choreography."""

from enum import StrEnum


class OrderStatus(StrEnum):
    """Order lifecycle states enforced across UC-013..UC-018."""

    PENDING = "PENDING"
    INVENTORY_RESERVED = "INVENTORY_RESERVED"
    PAYMENT_PENDING = "PAYMENT_PENDING"
    CONFIRMED = "CONFIRMED"
    SERVED = "SERVED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"
