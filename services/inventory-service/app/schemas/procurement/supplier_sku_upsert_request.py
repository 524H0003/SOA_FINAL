"""SupplierSkuUpsertRequest schema for mapping supplier SKU to ingredient."""

from pydantic import BaseModel, ConfigDict, Field


class SupplierSkuUpsertRequest(BaseModel):
    """Payload to bind a supplier SKU code to an internal ingredient UUID."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    supplier_sku: str = Field(..., min_length=1, max_length=64)
    supplier_item_name: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")
