"""Restaurant Schemas module."""

from pydantic import BaseModel, Field


class RestaurantCreateRequest(BaseModel):
    """Request to create a new restaurant."""

    name: str = Field(
        ..., min_length=1, max_length=100, json_schema_extra={"example": "Gourmet Restaurant"}
    )
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
