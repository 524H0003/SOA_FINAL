"""AdminUpdateUserRequest schema for UC-004 staff update and suspend/reactivate."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator

from app.helpers.phone_normalizer import PhoneNormalizer
from app.models.user_status import UserStatus


class AdminUpdateUserRequest(BaseModel):
    """Partial update payload for PATCH /api/v1/admin/users/{userId}."""

    full_name: str | None = Field(
        default=None,
        validation_alias=AliasChoices("full_name", "name"),
        min_length=1,
        max_length=255,
    )
    phone: str | None = Field(default=None, examples=["0908887766"])
    date_of_birth: date | None = Field(default=None)
    branch_id: str | None = Field(default=None, max_length=36)
    status: UserStatus | None = Field(default=None)
    password: str | None = Field(default=None, min_length=8, max_length=128)
    reason: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        """Normalize and validate Vietnam phone numbers when provided."""
        return PhoneNormalizer.normalize(value)
