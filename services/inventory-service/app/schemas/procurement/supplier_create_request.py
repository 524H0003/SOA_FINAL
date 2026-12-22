"""SupplierCreateRequest schema for POST /api/v1/suppliers (UC-042)."""

from pydantic import BaseModel, ConfigDict, Field


class SupplierCreateRequest(BaseModel):
    """Payload to register a contracted supplier."""

    name: str = Field(..., min_length=1, max_length=255)
    phone: str = Field(..., min_length=5, max_length=20)
    category: str = Field(default="GENERAL", min_length=1, max_length=100)
    contract_code: str = Field(..., min_length=1, max_length=64)
    is_primary: bool = Field(default=False)
    backup_supplier_ids: list[str] = Field(default_factory=list)
    is_active: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
