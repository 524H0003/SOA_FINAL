"""SupplierSkuResponse schema for vendor SKU mapping records."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SupplierSkuResponse(BaseModel):
    """Serialized supplier SKU to internal ingredient mapping."""

    id: str
    supplier_id: str
    ingredient_id: str
    supplier_sku: str
    supplier_item_name: str | None = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
