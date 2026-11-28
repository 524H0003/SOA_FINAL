"""CategoryCreateRequest schema."""

from pydantic import BaseModel, ConfigDict, Field


class CategoryCreateRequest(BaseModel):
    """Payload to create a menu category."""

    restaurant_id: str = Field(..., min_length=1, max_length=36)
    name: str = Field(..., min_length=1, max_length=100)
    display_order: int = Field(default=0, ge=0)
    is_active: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
