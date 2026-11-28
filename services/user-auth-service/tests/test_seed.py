"""Integration tests for user-auth-service seed CLI helper."""

import pytest
from sqlalchemy.orm import Session

from app.helper import create_user, main, seed_demo_accounts
from app.models.user import User

pytestmark = pytest.mark.integration


def test_seed_demo_accounts_is_idempotent(db_session: Session) -> None:
    """Seeding demo accounts creates 6 canonical accounts once and skips duplicates."""
    first_count = seed_demo_accounts("DemoPass123")
    assert first_count == 6
    second_count = seed_demo_accounts("DemoPass123")
    assert second_count == 0
    assert db_session.query(User).count() == 6


def test_create_user_and_cli_entry_points(db_session: Session) -> None:
    """Verify helper.create_user and CLI main() persist customer records cleanly."""
    created = create_user(
        email="seed.customer@hotpot.vn",
        password="SeedPassword123",  # noqa: S106
        full_name="Seeded User",
        phone="0907778899",
        date_of_birth="1999-12-31",
    )
    assert created.email == "seed.customer@hotpot.vn"
    assert created.permissions_bitmask == 1

    main(["--seed-demo", "--password", "DemoPass123"])
    main(
        [
            "--email",
            "cli.user@hotpot.vn",
            "--password",
            "CliPassword123",
            "--full-name",
            "CLI Customer",
            "--phone",
            "0906667788",
        ]
    )
    assert db_session.query(User).filter(User.email == "cli.user@hotpot.vn").first() is not None
