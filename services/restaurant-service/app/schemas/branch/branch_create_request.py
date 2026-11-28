"""BranchCreateRequest schema for UC-008."""

from pydantic import BaseModel, ConfigDict, Field


class BranchCreateRequest(BaseModel):
    """Payload to create a branch under an existing restaurant."""

    restaurant_id: str = Field(..., min_length=1, max_length=36)
    name: str = Field(..., min_length=1, max_length=255)
    address: str | None = Field(default=None)
    phone: str | None = Field(default=None, max_length=20)
    is_serving: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
