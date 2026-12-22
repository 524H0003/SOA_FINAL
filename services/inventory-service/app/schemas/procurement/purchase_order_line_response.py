"""PurchaseOrderLineResponse schema for UC-042."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class PurchaseOrderLineResponse(BaseModel):
    """Serialized purchase order line with ordered and received quantities."""

    id: str
    ingredient_id: str
    unit: str
    ordered_qty: Decimal
    received_qty: Decimal
    unit_cost: Decimal
    supplier_sku: str | None = None
    supplier_item_name: str | None = None

    model_config = ConfigDict(from_attributes=True)
