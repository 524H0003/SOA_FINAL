"""BranchCreateRequest definition."""

from pydantic import BaseModel, Field


class BranchCreateRequest(BaseModel):
    """Request to create a new branch."""

    name: str = Field(..., min_length=1, max_length=100, json_schema_extra={"example": "Branch 1"})
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
