"""UpdateUserRequest schema for UC-003 customer profile self-edit."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator

from app.helpers.phone_normalizer import PhoneNormalizer


class UpdateUserRequest(BaseModel):
    """Customer self-edit payload restricted to full_name, phone, and date_of_birth."""

    phone: str | None = Field(default=None, examples=["0901234567"])
    full_name: str | None = Field(
        default=None,
        validation_alias=AliasChoices("full_name", "name"),
        min_length=1,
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
