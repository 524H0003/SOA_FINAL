"""SupplierResponse schema for UC-042."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SupplierResponse(BaseModel):
    """Serialized supplier record."""

    id: str
    name: str
    phone: str
    category: str
    contract_code: str
    is_primary: bool = False
    backup_supplier_ids: list[str] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
