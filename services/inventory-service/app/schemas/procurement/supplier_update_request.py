"""SupplierUpdateRequest schema for PATCH /api/v1/suppliers/{id} (UC-042)."""

from pydantic import BaseModel, ConfigDict, Field


class SupplierUpdateRequest(BaseModel):
    """Partial update payload for a contracted supplier."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    phone: str | None = Field(default=None, min_length=5, max_length=20)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    is_primary: bool | None = Field(default=None)
    backup_supplier_ids: list[str] | None = Field(default=None)
    is_active: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
