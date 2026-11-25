"""Seed data utility tests using a per-test memory database."""

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user.create_user_request import CreateUserRequest
from app.services.user.UserService import UserService

pytestmark = pytest.mark.unit


def test_create_user_seed_data(db_session: Session) -> None:
    """Test that create_user helper function creates a user in the database."""
    # Create a user using the test session directly
    user_service = UserService(db_session)
    user_service.create(
        CreateUserRequest(
            email="test@example.com",
            password="shortpass",  # noqa: S106 - test fixture credential
            name="Test User",
            phone="0901234567",
            date_of_birth=None,
        )
    )

    # Verify the user was created
    user = db_session.query(User).filter(User.email == "test@example.com").first()
    assert user is not None
    assert user.email == "test@example.com"
    assert user.name == "Test User"
    assert user.phone == "0901234567"
    assert user.permissions_bitmask == 0  # Default permissions


def test_create_user_with_optional_fields_none(db_session: Session) -> None:
    """Test that create_user works with optional fields as None."""
    # Create a user with only required fields
    user_service = UserService(db_session)
    user_service.create(
        CreateUserRequest(
            email="random@example.com",
            password="shortpass",  # noqa: S106 - test fixture credential
            name=None,
            phone=None,
            date_of_birth=None,
        )
    )

    # Verify the user was created
    user = db_session.query(User).filter(User.email == "random@example.com").first()
    assert user is not None
    assert user.email == "random@example.com"
    # Optional fields remain None when not provided
    assert user.name is None
    assert user.phone is None
    assert user.date_of_birth is None


def test_create_user_duplicate_email(db_session: Session) -> None:
    """Test that creating a user with duplicate email raises an error."""
    # Create first user
    user_service = UserService(db_session)
    user_service.create(
        CreateUserRequest(
            email="duplicate@example.com",
            password="password123",  # noqa: S106 - test fixture credential
            name=None,
            phone=None,
            date_of_birth=None,
        )
    )

    # Try to create second user with same email
    with pytest.raises(IntegrityError):
        user_service.create(
            CreateUserRequest(
                email="duplicate@example.com",
                password="password456",  # noqa: S106 - test fixture credential
                name=None,
                phone=None,
                date_of_birth=None,
            )
        )
    # After IntegrityError, the transaction is rolled back, so count should be 1
    # But we need to rollback the session first
    db_session.rollback()
    assert db_session.query(User).count() == 1
