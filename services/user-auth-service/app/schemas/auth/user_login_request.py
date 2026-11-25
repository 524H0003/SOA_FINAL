"""UserLoginRequest definition."""

from pydantic import BaseModel, EmailStr


class UserLoginRequest(BaseModel):
    """Schema chứa thông tin yêu cầu đăng nhập hệ thống."""

    email: EmailStr
    password: str
