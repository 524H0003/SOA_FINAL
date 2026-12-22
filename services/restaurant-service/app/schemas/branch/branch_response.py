"""BranchResponse schema."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class BranchResponse(BaseModel):
    """Serialized restaurant branch."""

    id: str
    restaurant_id: str
    name: str
    address: str | None = None
    phone: str | None = None
    is_serving: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
