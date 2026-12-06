"""StockTransferStatus enum defining the lifecycle states of a stock transfer."""

from enum import StrEnum


class StockTransferStatus(StrEnum):
    """Lifecycle states for stock transfers between MAIN and KITCHEN warehouses."""

    DRAFT = "DRAFT"
    IN_TRANSIT = "IN_TRANSIT"
    RECEIVED = "RECEIVED"
    CANCELLED = "CANCELLED"
