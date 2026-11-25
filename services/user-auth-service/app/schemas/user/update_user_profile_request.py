"""UpdateUserRequest definition."""

from pydantic import BaseModel, EmailStr

from app.schemas.address.address import Address


class UpdateUserRequest(BaseModel):
    """Schema yêu cầu cập nhật thông tin người dùng."""

    email: EmailStr | None = None
    full_name: str | None = None
    phone: str | None = None
    status: str | None = None
    addresses: list[Address] | None = None
