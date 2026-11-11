"""Module định nghĩa các Pydantic Request và Response Schemas cho User & Auth Service."""

from pydantic import BaseModel, EmailStr


class UserRegisterRequest(BaseModel):
    """Schema chứa thông tin yêu cầu đăng ký tài khoản mới.

    Attributes:
        email (EmailStr): Địa chỉ email đăng ký (phải là duy nhất).
        password (str): Mật khẩu tài khoản dạng plain text.
        full_name (str): Họ và tên đầy đủ của người dùng.
        phone (str): Số điện thoại liên lạc.
    """

    email: EmailStr
    password: str
    full_name: str
    phone: str


class UserLoginRequest(BaseModel):
    """Schema chứa thông tin yêu cầu đăng nhập hệ thống."""

    email: EmailStr
    password: str


class UserLoginResponse(BaseModel):
    """Schema phản hồi kết quả đăng nhập thành công kèm theo JWT token và bitmask permissions."""

    access_token: str
    token_type: str = "bearer"
    permissions_bitmask: int


class UserResponse(BaseModel):
    """Schema trả về thông tin chi tiết tài khoản người dùng."""

    id: str
    email: EmailStr
    full_name: str
    status: str
    permissions_bitmask: int

    class Config:
        """Cấu hình Pydantic model behavior."""

        from_attributes = True


class RoleAssignRequest(BaseModel):
    """Schema yêu cầu gán vai trò và quyền hạn (bitmask) cho người dùng."""

    user_id: str
    role_id: str
    bitmask_permissions: int