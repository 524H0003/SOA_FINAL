"""Seed data utility tests using a per-test memory database."""

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.helper import create_user
from app.models.user import User

pytestmark = pytest.mark.unit


def test_create_user_seed_data(db_session: Session) -> None:
    """Test that create_user helper function creates a user in the database."""
    # Create a user using the helper function
    create_user(
        email="test@example.com",
        password="shortpass",  # noqa: S106 - test fixture credential
        name="Test User",
        phone="0901234567",
    )

    # Verify the user was created
    user = db_session.query(User).filter(User.email == "test@example.com").first()
    assert user is not None
    assert user.email == "test@example.com"
    assert user.name == "Test User"
    assert user.phone == "0901234567"
    assert user.permissions_bitmask == 0  # Default permissions


def test_create_user_with_random_data(db_session: Session) -> None:
    """Test that create_user generates random data for missing fields."""
    # Create a user with only required fields
    create_user(
        email="random@example.com",
        password="shortpass",  # noqa: S106 - test fixture credential
    )

    # Verify the user was created with generated data
    user = db_session.query(User).filter(User.email == "random@example.com").first()
    assert user is not None
    assert user.email == "random@example.com"
    assert user.name is not None
    assert user.phone is not None
    assert user.date_of_birth is not None
    # Addresses are separate entities, not a string property on User.
    assert user.addresses == []


def test_create_user_duplicate_email(db_session: Session) -> None:
    """Test that creating a user with duplicate email raises an error."""
    # Create first user
    create_user(
        email="duplicate@example.com",
        password="password123",  # noqa: S106 - test fixture credential
    )

    # Try to create second user with same email
    with pytest.raises(IntegrityError):
        create_user(
            email="duplicate@example.com",
            password="password456",  # noqa: S106 - test fixture credential
        )
    assert db_session.query(User).count() == 1
