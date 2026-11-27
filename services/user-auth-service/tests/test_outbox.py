"""Tests for user registration outbox events."""

from uuid import UUID

import pytest
from shared.outbox.event_outbox import EventOutbox
from sqlalchemy.orm import Session

from app.schemas.user.create_user_request import CreateUserRequest
from app.services.user.UserService import UserService

pytestmark = pytest.mark.integration


def test_create_user_writes_registration_event_in_transaction(db_session: Session) -> None:
    """Creating a user stores the registration event alongside the user."""
    user = UserService(db_session).create(
        CreateUserRequest(
            email="outbox@restaurant.com",
            password="secret123",  # noqa: S106 - test credential
            name="Outbox User",
            phone="0900000001",
            date_of_birth=None,
        )
    )

    events = db_session.query(EventOutbox).filter(EventOutbox.aggregate_id == UUID(user.id)).all()
    assert len(events) == 1
    assert events[0].event_type == "CustomerRegistered"
    assert events[0].payload == {
        "user_id": user.id,
        "email": user.email,
        "name": user.name,
    }
