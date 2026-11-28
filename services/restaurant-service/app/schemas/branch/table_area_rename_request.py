"""TableAreaRenameRequest schema for PATCH /api/v1/branches/{branchId}/table-areas."""

from pydantic import BaseModel, ConfigDict, Field


class TableAreaRenameRequest(BaseModel):
    """Bulk rename dining area across all non-deleted tables in a branch (UC-010)."""

    old_area_name: str = Field(..., min_length=1, max_length=100)
    new_area_name: str = Field(..., min_length=1, max_length=100)

    model_config = ConfigDict(extra="forbid")
