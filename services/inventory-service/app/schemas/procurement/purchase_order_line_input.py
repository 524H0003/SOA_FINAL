"""PurchaseOrderLineInput schema for UC-042 PO line items."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class PurchaseOrderLineInput(BaseModel):
    """Ordered ingredient line inside a purchase order."""

    ingredient_id: str | None = Field(default=None, min_length=1, max_length=36)
    supplier_sku: str | None = Field(default=None, min_length=1, max_length=100)
    supplier_item_name: str | None = Field(default=None, max_length=255)
    unit: str = Field(..., min_length=1, max_length=20)
    ordered_qty: Decimal = Field(..., gt=Decimal("0"))
    unit_cost: Decimal = Field(..., ge=Decimal("0"))

    model_config = ConfigDict(extra="forbid")
