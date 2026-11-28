"""CategoryUpdateRequest schema."""

from pydantic import BaseModel, ConfigDict, Field


class CategoryUpdateRequest(BaseModel):
    """Partial update payload for PATCH /api/v1/categories/{categoryId}."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    display_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
