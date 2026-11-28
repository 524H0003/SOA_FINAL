"""BranchUpdateRequest schema for UC-008."""

from pydantic import BaseModel, ConfigDict, Field


class BranchUpdateRequest(BaseModel):
    """Partial update payload for PATCH /api/v1/branches/{branchId}."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    address: str | None = Field(default=None)
    phone: str | None = Field(default=None, max_length=20)
    is_serving: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
