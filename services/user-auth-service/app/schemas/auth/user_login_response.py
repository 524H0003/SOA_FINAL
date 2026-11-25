"""UserLoginResponse definition."""

from pydantic import BaseModel


class UserLoginResponse(BaseModel):
    """Schema phản hồi kết quả đăng nhập thành công kèm theo JWT token và bitmask permissions."""

    access_token: str
    token_type: str = "bearer"  # noqa: S105 - OAuth scheme name, not a secret
    permissions_bitmask: int
