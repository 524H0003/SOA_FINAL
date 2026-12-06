"""StockLedgerType enum categorizing stock_ledger audit movements."""

from enum import StrEnum


class StockLedgerType(StrEnum):
    """Movement types recorded in the immutable stock_ledger audit trail."""

    INITIAL = "INITIAL"
    INBOUND = "INBOUND"
    ISSUE = "ISSUE"
    CONSUME_CONFIRM = "CONSUME_CONFIRM"
    MANUAL_LOSS = "MANUAL_LOSS"
    ADJUSTMENT = "ADJUSTMENT"
    WASTE_DISPOSAL = "WASTE_DISPOSAL"
    SHELF_LIFE_DISPOSAL = "SHELF_LIFE_DISPOSAL"
    TRANSFER_OUT = "TRANSFER_OUT"
    TRANSFER_IN = "TRANSFER_IN"
    HOLD_CONSUME = "HOLD_CONSUME"
