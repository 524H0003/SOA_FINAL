"""Pydantic schemas for User & Auth service."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field

from app.models.user import UserStatus


class LoginRequest(BaseModel):
    """User credentials request supporting either email or phone."""

    email: EmailStr | None = Field(None, examples=["student@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    password: str = Field(..., min_length=1, examples=["demo123"])


class CreateUserRequest(BaseModel):
    """Request to create a new user."""

    email: EmailStr = Field(..., examples=["newuser@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    password: str = Field(..., min_length=6, examples=["securePass123"])
    name: str | None = Field(None, examples=["New User"])
    date_of_birth: date | None = Field(None, examples=["2000-01-15"])


class UpdateUserRequest(BaseModel):
    """Request to update user profile."""

    email: EmailStr | None = Field(None, examples=["newuser@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    name: str | None = Field(None, examples=["Updated Name"])
    date_of_birth: date | None = Field(None, examples=["2000-01-15"])


class UserResponse(BaseModel):
    """Demographic and account profile details of a user."""

    user_id: str = Field(
        ...,
        validation_alias=AliasChoices("user_id", "id"),
        examples=["e5f6a7b8-c9d0-1234-efab-567890123456"],
    )
    email: str = Field(..., examples=["student@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    name: str | None = Field(None, examples=["Demo Student"])
    date_of_birth: date | None = Field(None, examples=["2000-01-15"])
    role_name: str = Field(..., examples=["CUSTOMER"])
    status: str = Field(..., examples=["active"])
    permissions_bitmask: int = Field(..., examples=[0])

    model_config = ConfigDict(from_attributes=True)


class UserListResponse(BaseModel):
    """User list item for admin."""

    user_id: str
    email: str
    name: str | None = None
    role_name: str
    status: str
    created_at: str

    model_config = ConfigDict(from_attributes=True)


class ErrorResponse(BaseModel):
    """Standard error response."""

    detail: str

    model_config = ConfigDict(from_attributes=True)


class RoleCreateRequest(BaseModel):
    """Request to create a new role."""

    role_name: str = Field(..., min_length=1, max_length=50, examples=["CASHIER"])
    role_bitmask: int = Field(..., ge=0, examples=[2])
    description: str | None = Field(None, examples=["Cashier role"])


class UpdateRoleRequest(BaseModel):
    """Request to update role bitmask."""

    role_bitmask: int = Field(..., ge=0, examples=[4])


class RoleResponse(BaseModel):
    """Role response."""

    role_name: str
    role_bitmask: int
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)


class AssignRoleRequest(BaseModel):
    """Request to assign role to user."""

    role_name: str = Field(..., min_length=1, max_length=50, examples=["CASHIER"])


class UpdateUserStatusRequest(BaseModel):
    """Request to update user status."""

    user_status: UserStatus = Field(..., examples=["suspended"])


class SessionResponse(BaseModel):
    """Session response."""

    session_id: str
    user_id: str
    created_at: str
    last_seen: str
    refresh_expires_at: str
    revoked_at: str | None = None
    user_agent: str | None = None
    ip_address: str | None = None

    model_config = ConfigDict(from_attributes=True)
