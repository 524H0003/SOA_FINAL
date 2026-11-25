"""UserRegisterRequest definition."""

from pydantic import BaseModel, EmailStr, Field

from app.schemas.address.address import Address


class UserRegisterRequest(BaseModel):
    """Schema chứa thông tin yêu cầu đăng ký tài khoản mới.

    Attributes:
        email (EmailStr): Địa chỉ email đăng ký (phải là duy nhất).
        password (str): Mật khẩu tài khoản dạng plain text.
        full_name (str): Họ và tên đầy đủ của người dùng.
        phone (str): Số điện thoại liên lạc.
        addresses (List[Address]): Danh sách địa chỉ của người dùng.
    """

    email: EmailStr
    password: str
    full_name: str
    phone: str
    addresses: list[Address] = Field(default_factory=list, description="Danh sách địa chỉ")
