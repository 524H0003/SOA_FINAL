"""Helper script for creating seed data from CLI."""

import argparse
from contextlib import closing
from datetime import date

from mimesis import Address, Person

from app.core.database import get_db
from app.schemas.user.create_user_request import CreateUserRequest
from app.services.user.UserService import get_user_service

# Initialize mimesis providers
person = Person()
addr_provider = Address()


def create_user(
    email: str,
    password: str,
    name: str | None = None,
    phone: str | None = None,
    date_of_birth: str | None = None,
    address: str | None = None,
) -> None:
    """Create seed data and close the database session even when creation fails."""
    name = name or person.name()
    phone = phone or person.telephone()
    birthdate = date.fromisoformat(date_of_birth) if date_of_birth else person.birthdate()
    address = address or addr_provider.address()

    with closing(get_db()) as sessions:
        user_service = get_user_service(next(sessions))
        user_service.create(
            CreateUserRequest(
                email=email,
                password=password,
                name=name,
                phone=phone,
                date_of_birth=birthdate,
                address=address,
            )
        )


def main() -> None:
    """Parse command-line arguments and create one seeded user."""
    parser = argparse.ArgumentParser(description="Create seed data for User & Auth Service")
    parser.add_argument("--email", required=True, help="Email")
    parser.add_argument("--password", required=True, help="Password")
    parser.add_argument("--name", help="Full name (optional)")
    parser.add_argument("--phone", help="Phone (optional)")
    parser.add_argument("--date-of-birth", help="Date of birth (optional)")
    parser.add_argument("--address", help="Address (optional)")

    args = parser.parse_args()

    create_user(
        email=args.email,
        password=args.password,
        name=args.name,
        phone=args.phone,
        date_of_birth=args.date_of_birth,
        address=args.address,
    )


if __name__ == "__main__":
    main()
