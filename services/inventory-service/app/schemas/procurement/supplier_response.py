"""SupplierResponse schema for UC-043."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SupplierResponse(BaseModel):
    """Serialized supplier record."""

    id: str
    name: str
    phone: str
    category: str
    contract_code: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
