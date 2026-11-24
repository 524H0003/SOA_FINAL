"""CLI helper for Inventory Service - seed data generation."""

import argparse
import sys
from decimal import Decimal
from uuid import uuid4
from sqlalchemy.orm import Session
from mimesis import Food, Generic
from mimesis.locales import Locale

from app.core.config import settings
from app.core.database import engine, SessionLocal, Base
from app.models.inventory import Inventory
from app.models.ingredient import Ingredient

# Initialize mimesis providers
food = Food(Locale.EN)
generic = Generic(Locale.EN)

def init_db():
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully.")

def seed_ingredients(db: Session, count: int = 20) -> list:
    """Seed ingredients with realistic data."""
    ingredients = []
    for _ in range(count):
        ingredient = Ingredient(
            id=str(uuid4()),
            name=food.vegetable() + " " + generic.text.word(),
            description=food.description(),
            unit=generic.choice(["kg", "g", "l", "ml", "pcs"]),
            cost_per_unit=Decimal(str(generic.numeric.decimal_number(start=1000, end=50000))),
            supplier_id=str(uuid4()) if generic.random.random() > 0.3 else None,
        )
        db.add(ingredient)
        ingredients.append(ingredient)
    db.commit()
    for ing in ingredients:
        db.refresh(ing)
    print(f"Seeded {len(ingredients)} ingredients.")
    return ingredients

def seed_inventories(db: Session, ingredients: list, count: int = 20) -> list:
    """Seed inventory records for ingredients."""
    inventories = []
    for ingredient in ingredients[:count]:
        inventory = Inventory(
            id=str(uuid4()),
            ingredient_id=ingredient.id,
            quantity=Decimal(str(generic.numeric.decimal_number(start=10, end=500))),
            unit=ingredient.unit,
            min_threshold=Decimal(str(generic.numeric.decimal_number(start=5, end=20))),
            max_threshold=Decimal(str(generic.numeric.decimal_number(start=100, end=1000))),
        )
        db.add(inventory)
        inventories.append(inventory)
    db.commit()
    for inv in inventories:
        db.refresh(inv)
    print(f"Seeded {len(inventories)} inventory records.")
    return inventories

def seed_all(ingredient_count: int = 20, inventory_count: int = 20):
    """Seed all data."""
    db = SessionLocal()
    try:
        ingredients = seed_ingredients(db, ingredient_count)
        seed_inventories(db, ingredients, inventory_count)
        print("All seed data created successfully!")
    finally:
        db.close()

def main():
    """Main CLI entry point."""
    parser = argparse.ArgumentParser(description="Inventory Service CLI Helper")
    subparsers = parser.add_subparsers(dest="command", help="Available commands")

    # init-db command
    subparsers.add_parser("init-db", help="Initialize database tables")

    # seed command
    seed_parser = subparsers.add_parser("seed", help="Seed database with test data")
    seed_parser.add_argument("--ingredients", type=int, default=20, help="Number of ingredients to seed")
    seed_parser.add_argument("--inventories", type=int, default=20, help="Number of inventory records to seed")

    args = parser.parse_args()

    if args.command == "init-db":
        init_db()
    elif args.command == "seed":
        seed_all(args.ingredients, args.inventories)
    else:
        parser.print_help()
        sys.exit(1)

if __name__ == "__main__":
    main()