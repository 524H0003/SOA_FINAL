"""UserResponse schema returning profile, branch assignment, and live 16-bit RBAC."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, Field


class UserResponse(BaseModel):
    """Publicly safe user profile response without password hashes."""

    user_id: str = Field(
        ...,
        validation_alias=AliasChoices("user_id", "id"),
    )
    email: str
    phone: str | None = None
    full_name: str | None = None
    date_of_birth: date | None = None
    branch_id: str | None = None
    role_name: str
    status: str
    is_active: bool = True
    permissions_bitmask: int

    model_config = ConfigDict(from_attributes=True)
