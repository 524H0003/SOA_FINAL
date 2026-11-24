"""Pydantic schemas for User & Auth service."""

from typing import Optional
from datetime import date
from pydantic import BaseModel, Field, EmailStr

class LoginRequest(BaseModel):
    """User credentials request supporting either email or phone."""

    email: Optional[EmailStr] = Field(None, example="student@university.edu.vn")
    phone: Optional[str] = Field(None, example="0900000000")
    password: str = Field(..., min_length=1, example="demo123")

class CreateUserRequest(BaseModel):
    """Request to create a new user."""

    email: EmailStr = Field(..., example="newuser@university.edu.vn")
    phone: Optional[str] = Field(None, example="0900000000")
    password: str = Field(..., min_length=6, example="securePass123")
    name: Optional[str] = Field(None, example="New User")
    date_of_birth: Optional[date] = Field(None, example="2000-01-15")
    address: Optional[str] = Field(None, example="123 Main Street, Hanoi")

class UserResponse(BaseModel):
    """Demographic and account profile details of a user."""

    user_id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    email: str = Field(..., example="student@university.edu.vn")
    phone: Optional[str] = Field(None, example="0900000000")
    name: Optional[str] = Field(None, example="Demo Student")
    date_of_birth: Optional[date] = Field(None, example="2000-01-15")
    address: Optional[str] = Field(None, example="123 Main Street, Hanoi")
    permissions_bitmask: int = Field(..., example=1)

    class Config:
        from_attributes = True

class ErrorResponse(BaseModel):
    """Standard error response."""

    detail: str = Field(..., example="Invalid credentials or token")

class UserPublicResponse(BaseModel):
    """Public user information for lookup by user_id."""
    user_id: str
    email: str
    name: Optional[str] = None