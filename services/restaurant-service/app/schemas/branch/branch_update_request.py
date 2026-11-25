"""BranchUpdateRequest definition."""

from pydantic import BaseModel, Field

from app.models.branch_status import BranchStatus


class BranchUpdateRequest(BaseModel):
    """Request to update a branch."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Branch 1"}
    )
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    status: BranchStatus | None = Field(None, json_schema_extra={"example": BranchStatus.OPEN})
