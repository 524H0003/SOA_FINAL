"""CategoryCreateRequest definition."""

from pydantic import BaseModel, Field


class CategoryCreateRequest(BaseModel):
    """Request to create a new category."""

    name: str = Field(
        ..., min_length=1, max_length=100, json_schema_extra={"example": "Appetizers"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Starters and small plates"}
    )
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
