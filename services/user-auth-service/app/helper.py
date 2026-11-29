"""Seed CLI helper for User & Auth Service development and demo accounts."""

import argparse
from contextlib import closing
from datetime import date

from app.core.database import get_db, init_database
from app.models.user import User
from app.models.user_role import UserRole
from app.models.user_status import UserStatus
from app.schemas.user.create_user_request import CreateUserRequest
from app.schemas.user.user_response import UserResponse
from app.services.security.security_service import SecurityService
from app.services.user.user_service import UserService

SUPER_ADMIN_ROLE_NAME = "SUPER_ADMIN"
SUPER_ADMIN_BITMASK = (1 << 12) - 1  # 4095 (all 12 active 16-bit flags)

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
        "full_name": "Branch Manager Q1",
        "role_name": "MANAGER",
        "branch_id": "branch-q1",
    },
    {
        "email": "waiter.q1@hotpot.vn",
        "phone": "0901000003",
        "full_name": "Waiter Cashier Q1",
        "role_name": "WAITER_CASHIER",
        "branch_id": "branch-q1",
    },
    {
        "email": "kitchen.q1@hotpot.vn",
        "phone": "0901000004",
        "full_name": "Kitchen KDS Q1",
        "role_name": "KITCHEN_KDS",
        "branch_id": "branch-q1",
    },
    {
        "email": "marketing@hotpot.vn",
        "phone": "0901000005",
        "full_name": "Marketing Specialist",
        "role_name": "MARKETING",
        "branch_id": None,
    },
    {
        "email": "customer@hotpot.vn",
        "phone": "0901000006",
        "full_name": "Demo Customer",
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
    """Register one customer account and close the database session cleanly."""
    birthdate = date.fromisoformat(date_of_birth) if date_of_birth else None
    with closing(get_db()) as sessions:
        db = next(sessions)
        service = UserService(db)
        user = service.register_customer(
            CreateUserRequest(
                email=email,
                password=password,
                full_name=full_name,
                phone=phone,
                date_of_birth=birthdate,
            )
        )
        return UserResponse.model_validate(user)


def seed_demo_accounts(default_password: str) -> int:
    """Idempotently seed all 6 canonical role demo accounts."""
    init_database()
    created = 0
    with closing(get_db()) as sessions:
        db = next(sessions)
        for account in DEMO_ACCOUNTS:
            email = str(account["email"])
            existing = db.query(User).filter(User.email == email).first()
            if existing is not None:
                if existing.full_name in {"System IT Admin", "Quản trị HTTT"} and account["full_name"]:
                    existing.full_name = str(account["full_name"])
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


def seed_super_admin(
    *,
    email: str = "owner@hotpot.vn",
    password: str,
    full_name: str = "Chủ sở hữu hệ thống",
) -> UserResponse:
    """Idempotently upsert SUPER_ADMIN (4095) role and owner handover account."""
    init_database()
    normalized_email = email.strip().lower()
    with closing(get_db()) as sessions:
        db = next(sessions)
        role = db.query(UserRole).filter(UserRole.role_name == SUPER_ADMIN_ROLE_NAME).first()
        if role is None:
            db.add(
                UserRole(
                    role_name=SUPER_ADMIN_ROLE_NAME,
                    role_bitmask=SUPER_ADMIN_BITMASK,
                    description="Optional owner full-control handover role (all 12 active bits)",
                )
            )
            db.flush()
        elif role.role_bitmask != SUPER_ADMIN_BITMASK:
            role.role_bitmask = SUPER_ADMIN_BITMASK

        existing = db.query(User).filter(User.email == normalized_email).first()
        if existing is None:
            existing = User(
                email=normalized_email,
                phone=None,
                password_hash=SecurityService.hash_password(password),
                full_name=full_name,
                role_name=SUPER_ADMIN_ROLE_NAME,
                branch_id=None,
                status=UserStatus.ACTIVE,
                is_active=True,
                is_deleted=False,
            )
            db.add(existing)
        else:
            existing.role_name = SUPER_ADMIN_ROLE_NAME
            existing.branch_id = None
            existing.status = UserStatus.ACTIVE
            existing.is_active = True
            existing.is_deleted = False
        db.commit()
        db.refresh(existing)
        return UserResponse.model_validate(existing)


def main(argv: list[str] | None = None) -> None:
    """Parse CLI arguments to seed demo accounts, SUPER_ADMIN, or a single user."""
    parser = argparse.ArgumentParser(description="Seed helper for User & Auth Service")
    parser.add_argument("--seed-demo", action="store_true", help="Seed canonical 6 demo accounts")
    parser.add_argument(
        "--seed-super-admin",
        action="store_true",
        help="Upsert optional SUPER_ADMIN (4095) owner handover account",
    )
    parser.add_argument("--email", help="Account email")
    parser.add_argument("--password", required=True, help="Password (minimum 8 characters)")
    parser.add_argument("--full-name", help="Full name")
    parser.add_argument("--phone", help="Vietnam phone number")
    parser.add_argument("--date-of-birth", help="ISO date YYYY-MM-DD")

    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_demo_accounts(args.password)
        return
    if args.seed_super_admin:
        seed_super_admin(
            email=args.email or "owner@hotpot.vn",
            password=args.password,
            full_name=args.full_name or "Chủ sở hữu hệ thống",
        )
        return
    if not args.email:
        parser.error("--email is required unless --seed-demo or --seed-super-admin is passed")
    create_user(
        email=args.email,
        password=args.password,
        full_name=args.full_name,
        phone=args.phone,
        date_of_birth=args.date_of_birth,
    )


if __name__ == "__main__":
    main()
