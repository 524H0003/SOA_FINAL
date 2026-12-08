"""AdminCreateUserRequest schema for UC-004 staff account provisioning."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator

from app.helpers.phone_normalizer import PhoneNormalizer


class AdminCreateUserRequest(BaseModel):
    """Payload for IT_ADMIN creating a branch-scoped staff account."""

    email: str = Field(..., min_length=3, max_length=255, examples=["waiter.q1@hotpot.vn"])
    phone: str | None = Field(default=None, examples=["0908887766"])
    password: str = Field(..., min_length=8, max_length=128, examples=["StaffPass123"])
    full_name: str = Field(
        ...,
        validation_alias=AliasChoices("full_name", "name"),
        min_length=1,
        max_length=255,
        examples=["Tran Thi B"],
    )
    date_of_birth: date | None = Field(default=None, examples=["1998-05-20"])
    role_name: str = Field(..., min_length=1, max_length=50, examples=["WAITER_CASHIER"])
    branch_id: str | None = Field(default=None, max_length=36, examples=["branch-q1"])

    model_config = ConfigDict(extra="forbid")

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        """Normalize and validate Vietnam phone numbers when provided."""
        return PhoneNormalizer.normalize(value)
