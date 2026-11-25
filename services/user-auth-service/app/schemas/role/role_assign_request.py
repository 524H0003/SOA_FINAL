"""RoleAssignRequest definition."""

from pydantic import BaseModel


class RoleAssignRequest(BaseModel):
    """Schema yêu cầu gán vai trò và quyền hạn (bitmask) cho người dùng."""

    user_id: str
    role_id: str
    bitmask_permissions: int
