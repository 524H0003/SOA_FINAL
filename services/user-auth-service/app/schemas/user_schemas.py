"""Module định nghĩa các Pydantic Request và Response Schemas cho User & Auth Service."""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List


class AddressCoordinate(BaseModel):
    """Tọa độ địa lý chính xác (latitude, longitude)."""

    latitude: float = Field(..., ge=-90, le=90,
                            description="Vĩ độ (-90 đến 90)")
    longitude: float = Field(..., ge=-180, le=180,
                             description="Kinh độ (-180 đến 180)")


class AddressPhysical(BaseModel):
    """Địa chỉ vật lý dễ đọc cho người dùng."""

    street: str = Field(..., description="Số nhà, tên đường")
    ward: Optional[str] = Field(None, description="Phường/Xã")
    district: Optional[str] = Field(None, description="Quận/Huyện")
    city: str = Field(..., description="Thành phố/Tỉnh")
    country: str = Field(default="Vietnam", description="Quốc gia")


class Address(BaseModel):
    """Địa chỉ đầy đủ bao gồm địa chỉ vật lý và tọa độ."""

    physical: AddressPhysical = Field(...,
                                      description="Địa chỉ vật lý hiển thị cho người dùng")
    coordinate: AddressCoordinate = Field(...,
                                          description="Tọa độ chính xác để định vị")
    label: Optional[str] = Field(
        None, description="Nhãn địa chỉ (ví dụ: Nhà, Công ty, Mặc định)")
    is_default: bool = Field(default=False, description="Địa chỉ mặc định")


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
    addresses: List[Address] = Field(
        default_factory=list, description="Danh sách địa chỉ")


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
    addresses: List[Address] = Field(
        default_factory=list, description="Danh sách địa chỉ")

    class Config:
        """Cấu hình Pydantic model behavior."""

        from_attributes = True


class RoleAssignRequest(BaseModel):
    """Schema yêu cầu gán vai trò và quyền hạn (bitmask) cho người dùng."""

    user_id: str
    role_id: str
    bitmask_permissions: int


class UpdateUserRequest(BaseModel):
    """Schema yêu cầu cập nhật thông tin người dùng."""

    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[str] = None
    addresses: Optional[List[Address]] = None


class AddAddressRequest(BaseModel):
    """Schema yêu cầu thêm địa chỉ mới cho người dùng."""

    address: Address = Field(..., description="Thông tin địa chỉ đầy đủ")


class UpdateAddressRequest(BaseModel):
    """Schema yêu cầu cập nhật địa chỉ hiện có."""

    address_id: str = Field(..., description="ID của địa chỉ cần cập nhật")
    address: Address = Field(..., description="Thông tin địa chỉ mới")


class DeleteAddressRequest(BaseModel):
    """Schema yêu cầu xóa địa chỉ."""

    address_id: str = Field(..., description="ID của địa chỉ cần xóa")


class SetDefaultAddressRequest(BaseModel):
    """Schema yêu cầu đặt địa chỉ mặc định."""

    address_id: str = Field(...,
                            description="ID của địa chỉ cần đặt làm mặc định")
