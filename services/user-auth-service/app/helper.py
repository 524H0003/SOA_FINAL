"""Seed CLI helper for User & Auth Service development and demo accounts."""

import argparse
from contextlib import closing
from datetime import date

from app.core.database import get_db, init_database
from app.models.user import User
from app.models.user_status import UserStatus
from app.schemas.user.user_response import UserResponse
from app.services.security.security_service import SecurityService

DEMO_ACCOUNTS: tuple[dict[str, str | None], ...] = (
    {
        "email": "admin@hotpot.vn",
        "phone": "0901000001",
        "full_name": "Quản trị Hệ thống",
        "role_name": "IT_ADMIN",
        "branch_id": None,
    },
    {
        "email": "manager.q1@hotpot.vn",
        "phone": "0901000002",
        "full_name": "Quản lý Nhà hàng",
        "role_name": "MANAGER",
        "branch_id": "branch-q1",
    },
    {
        "email": "waiter.q1@hotpot.vn",
        "phone": "0901000003",
        "full_name": "Nhân viên Phục vụ",
        "role_name": "WAITER_CASHIER",
        "branch_id": "branch-q1",
    },
    {
        "email": "kitchen.q1@hotpot.vn",
        "phone": "0901000004",
        "full_name": "Nhân viên Bếp KDS",
        "role_name": "KITCHEN_KDS",
        "branch_id": "branch-q1",
    },
    {
        "email": "marketing@hotpot.vn",
        "phone": "0901000005",
        "full_name": "Nhân viên Marketing",
        "role_name": "MARKETING",
        "branch_id": None,
    },
    {
        "email": "customer@hotpot.vn",
        "phone": "0901000006",
        "full_name": "Khách hàng Demo",
        "role_name": "CUSTOMER",
        "branch_id": None,
    },
)


def create_user(
    *,
    email: str,
    password: str,
    full_name: str | None = None,
    phone: str | None = None,
    date_of_birth: str | None = None,
) -> UserResponse:
    """Create one customer account and close the database session cleanly."""
    birthdate = date.fromisoformat(date_of_birth) if date_of_birth else None
    with closing(get_db()) as sessions:
        db = next(sessions)
        user = User(
            email=email.lower(),
            phone=phone,
            password_hash=SecurityService.hash_password(password),
            full_name=full_name,
            date_of_birth=birthdate,
            role_name="CUSTOMER",
            branch_id=None,
            status=UserStatus.ACTIVE,
            is_active=True,
            is_deleted=False,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return UserResponse.model_validate(user)


def seed_demo_accounts(default_password: str) -> int:
    """Idempotently seed all 6 canonical role demo accounts."""
    init_database()
    created = 0
    with closing(get_db()) as sessions:
        db = next(sessions)
        for account in DEMO_ACCOUNTS:
            email = str(account["email"])
            if db.query(User).filter(User.email == email).first() is not None:
                continue
            db.add(
                User(
                    email=email,
                    phone=account["phone"],
                    password_hash=SecurityService.hash_password(default_password),
                    full_name=account["full_name"],
                    role_name=str(account["role_name"]),
                    branch_id=account["branch_id"],
                    status=UserStatus.ACTIVE,
                    is_active=True,
                    is_deleted=False,
                )
            )
            created += 1
        db.commit()
    return created


def main(argv: list[str] | None = None) -> None:
    """Parse CLI arguments to seed demo accounts or create a single user."""
    parser = argparse.ArgumentParser(description="Seed helper for User & Auth Service")
    parser.add_argument("--seed-demo", action="store_true", help="Seed canonical 6 demo accounts")
    parser.add_argument("--email", help="Customer email")
    parser.add_argument("--password", required=True, help="Password (minimum 8 characters)")
    parser.add_argument("--full-name", help="Full name")
    parser.add_argument("--phone", help="Vietnam phone number")
    parser.add_argument("--date-of-birth", help="ISO date YYYY-MM-DD")

    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_demo_accounts(args.password)
        return
    if not args.email:
        parser.error("--email is required unless --seed-demo is passed")
    create_user(
        email=args.email,
        password=args.password,
        full_name=args.full_name,
        phone=args.phone,
        date_of_birth=args.date_of_birth,
    )


if __name__ == "__main__":
    main()
