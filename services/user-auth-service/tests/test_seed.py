"""Integration tests for user-auth-service seed CLI helper."""

import pytest
from sqlalchemy.orm import Session

from app.helper import (
    SUPER_ADMIN_BITMASK,
    SUPER_ADMIN_ROLE_NAME,
    create_user,
    main,
    seed_demo_accounts,
    seed_super_admin,
)
from app.models.role import Role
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


def test_seed_super_admin_is_idempotent(db_session: Session) -> None:
    """Seeding optional SUPER_ADMIN (4095) creates the owner role and user idempotently."""
    first = seed_super_admin("owner@hotpot.vn", "OwnerPass123", "System Owner")
    assert first is True
    role = db_session.query(Role).filter(Role.name == SUPER_ADMIN_ROLE_NAME).first()
    assert role is not None
    assert role.permissions_bitmask == SUPER_ADMIN_BITMASK == 4095

    owner = db_session.query(User).filter(User.email == "owner@hotpot.vn").first()
    assert owner is not None
    assert owner.permissions_bitmask == 4095
    assert owner.branch_id is None
    assert owner.is_active is True

    second = seed_super_admin("owner@hotpot.vn", "OwnerPass123", "System Owner")
    assert second is False
