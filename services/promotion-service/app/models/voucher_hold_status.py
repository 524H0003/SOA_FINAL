"""VoucherHoldStatus enumeration matching voucher-hold-state.puml."""

from enum import StrEnum


class VoucherHoldStatus(StrEnum):
    """Lifecycle states of an atomic voucher hold reservation."""

    AVAILABLE = "AVAILABLE"
    HELD = "HELD"
    PAYMENT_PENDING = "PAYMENT_PENDING"
    CONSUMED = "CONSUMED"
    RELEASED = "RELEASED"
    RECONCILING = "RECONCILING"
