"""Pydantic schemas for User & Auth service."""

from typing import Optional
from datetime import date
from pydantic import BaseModel, Field

class LoginRequest(BaseModel):
    """User credentials request supporting either email or username."""

    username: Optional[str] = Field(None, example="student")
    password: str = Field(..., min_length=1, example="demo123")

class CreateUserRequest(BaseModel):
    """Request to create a new user."""

    username: str = Field(..., min_length=3, max_length=50, example="newuser")
    email: str = Field(..., example="newuser@university.edu.vn")
    password: str = Field(..., min_length=6, example="securePass123")
    name: str = Field(None, example="New User")
    phone: str = Field(None, example="0900000000")
    date_of_birth: date = Field(None, example="2000-01-15")
    address: str = Field(None, example="123 Main Street, Hanoi")
    citizen_id: str = Field(None, example="001234567890")

class UserResponse(BaseModel):
    """Demographic and account profile details of a user."""

    user_id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    email: str = Field(..., example="student@university.edu.vn")
    name: Optional[str] = Field(None, example="Demo Student")
    phone: Optional[str] = Field(None, example="0900000000")
    date_of_birth: Optional[date] = Field(None, example="2000-01-15")
    address: Optional[str] = Field(None, example="123 Main Street, Hanoi")
    citizen_id: Optional[str] = Field(None, example="001234567890")

    class Config:
        from_attributes = True

class ErrorResponse(BaseModel):
    """Standard error response."""

    detail: str = Field(..., example="Invalid credentials or token")

class UserPublicResponse(BaseModel):
    """Public user information for lookup by user_id."""
    user_id: str
    username: str
    email: str
    name: Optional[str] = None