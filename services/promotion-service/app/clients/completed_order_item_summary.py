"""CompletedOrderItemSummary DTO returned by OrderClient for UC-041 BOM cost calculation."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class CompletedOrderItemSummary(BaseModel):
    """Minimal line item fields from a completed order."""

    menu_item_id: str
    quantity: int
    quantity_factor: Decimal = Decimal("1.00")
    unit_price: Decimal = Decimal("0.00")

    model_config = ConfigDict(extra="ignore")
