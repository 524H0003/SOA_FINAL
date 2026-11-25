"""UpdateUserRequest definition."""

from pydantic import BaseModel, EmailStr


class UpdateUserRequest(BaseModel):
    """Schema yêu cầu cập nhật thông tin người dùng."""

    email: EmailStr | None = None
    full_name: str | None = None
    phone: str | None = None
    status: str | None = None
