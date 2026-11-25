"""UserResponse definition."""

from datetime import date

from pydantic import AliasChoices, BaseModel, ConfigDict, Field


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
