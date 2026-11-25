"""CreateUserRequest definition."""

from datetime import date

from pydantic import BaseModel, EmailStr, Field


class CreateUserRequest(BaseModel):
    """Request to create a new user."""

    email: EmailStr = Field(..., examples=["newuser@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    password: str = Field(..., min_length=6, examples=["securePass123"])
    name: str | None = Field(None, examples=["New User"])
    date_of_birth: date | None = Field(None, examples=["2000-01-15"])
