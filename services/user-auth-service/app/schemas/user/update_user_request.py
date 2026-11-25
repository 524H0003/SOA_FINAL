"""UpdateUserRequest definition."""

from datetime import date

from pydantic import BaseModel, EmailStr, Field


class UpdateUserRequest(BaseModel):
    """Request to update user profile."""

    email: EmailStr | None = Field(None, examples=["newuser@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    name: str | None = Field(None, examples=["Updated Name"])
    date_of_birth: date | None = Field(None, examples=["2000-01-15"])
