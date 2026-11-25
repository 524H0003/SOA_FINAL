"""CategoryUpdateRequest definition."""

from pydantic import BaseModel, Field


class CategoryUpdateRequest(BaseModel):
    """Request to update a category."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Appetizers"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Starters and small plates"}
    )
