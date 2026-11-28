"""CreateUserRequest schema for UC-006 public customer self-registration."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.helpers.phone_normalizer import PhoneNormalizer


class CreateUserRequest(BaseModel):
    """Customer registration payload enforcing BR-001 password and VN phone rules."""

    email: EmailStr = Field(..., examples=["customer@hotpot.vn"])
    phone: str | None = Field(default=None, examples=["0901234567"])
    password: str = Field(..., min_length=8, max_length=128, examples=["SecurePass123"])
    full_name: str | None = Field(
        default=None,
        validation_alias=AliasChoices("full_name", "name"),
        max_length=255,
        examples=["Nguyen Van A"],
    )
    date_of_birth: date | None = Field(default=None, examples=["2000-01-15"])

    model_config = ConfigDict(extra="forbid")

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        """Normalize and validate Vietnam phone numbers when provided."""
        return PhoneNormalizer.normalize(value)
