"""HoldStatus enum implementing inventory-hold-state.puml lifecycle states."""

from enum import StrEnum


class HoldStatus(StrEnum):
    """Lifecycle states of a stock hold reservation (UC-026, UC-027)."""

    RESERVED = "RESERVED"
    PAYMENT_PENDING = "PAYMENT_PENDING"
    RECONCILING = "RECONCILING"
    CONSUMED = "CONSUMED"
    RELEASED = "RELEASED"
    EXPIRED = "EXPIRED"
