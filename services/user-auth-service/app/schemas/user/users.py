"""Users module."""

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    """User credentials request supporting either email or phone."""

    email: EmailStr | None = Field(None, examples=["student@university.edu.vn"])
    phone: str | None = Field(None, examples=["0900000000"])
    password: str = Field(..., min_length=1, examples=["demo123"])
