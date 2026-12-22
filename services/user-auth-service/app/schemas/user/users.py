"""LoginRequest schema supporting email or normalized VN phone login."""

from typing import Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.helpers.phone_normalizer import PhoneNormalizer


class LoginRequest(BaseModel):
    """Credentials payload requiring login username/email or phone plus password."""

    email: str | None = Field(
        default=None, min_length=3, max_length=255, examples=["customer@hotpot.vn"]
    )
    phone: str | None = Field(default=None, examples=["0901234567"])
    password: str = Field(..., min_length=1, max_length=128, examples=["SecurePass123"])

    model_config = ConfigDict(extra="forbid")

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        """Normalize Vietnam phone format for lookup."""
        return PhoneNormalizer.normalize(value)

    @model_validator(mode="after")
    def require_identifier(self) -> Self:
        """Ensure at least one of email or phone is supplied."""
        if not self.email and not self.phone:
            raise ValueError("Either email or phone must be provided")
        return self
