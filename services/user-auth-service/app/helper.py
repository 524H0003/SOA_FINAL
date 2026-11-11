"""Helper script for creating seed data from CLI."""

import random

from mimesis import Person, Address

from app.services.UserService import get_user_service
from app.core.database import get_db
from app.schemas.users import CreateUserRequest

# Initialize mimesis providers
person = Person()
addr_provider = Address()

def create_user(
    username: str,
    password: str,
    email: str = None,
    name: str = None,
    phone: str = None,
    date_of_birth: str = None,
    address: str = None,
    citizen_id: str = None,
) -> None:
    """Create a new user with provided data, generating random values for missing fields."""
    # Get the actual session from the generator
    session = next(get_db())
    userService = get_user_service(session)

    # Generate random values for fields not provided
    name = name or person.name()
    email = email or person.email()
    phone = phone or person.telephone()
    date_of_birth = date_of_birth or str(person.birthdate())
    address = address or addr_provider.address()
    citizen_id = citizen_id or ''.join([str(random.randint(0, 9)) for _ in range(12)])

    userService.create(
        CreateUserRequest(
            username=username,
            password=password,
            name=name,
            email=email,
            phone=phone,
            date_of_birth=date_of_birth,
            address=address,
            citizen_id=citizen_id,
        )
    )

    print(f"User {username} created successfully.")

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Create seed data for User & Auth Service")
    parser.add_argument("--username", required=True, help="Username")
    parser.add_argument("--password", required=True, help="Password")
    parser.add_argument("--email", help="Email (optional)")
    parser.add_argument("--name", help="Full name (optional)")
    parser.add_argument("--phone", help="Phone (optional)")
    parser.add_argument("--date-of-birth", help="Date of birth (optional)")
    parser.add_argument("--address", help="Address (optional)")
    parser.add_argument("--citizen-id", help="Citizen ID (optional)")

    args = parser.parse_args()

    create_user(
        username=args.username,
        password=args.password,
        email=args.email,
        name=args.name,
        phone=args.phone,
        date_of_birth=args.date_of_birth,
        address=args.address,
        citizen_id=args.citizen_id,
    )