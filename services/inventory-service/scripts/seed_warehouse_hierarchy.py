#!/usr/bin/env python3
"""Seed script to create MAIN and KITCHEN warehouses for all branches."""

import sys
from uuid import uuid4

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Base, init_database
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType


def get_branch_ids(db: Session) -> list[str]:
    """Get all branch IDs from the restaurant service or use defaults."""
    # For now, we'll use a default branch ID
    # In production, this would call the Restaurant Service
    return ["branch-001", "branch-002", "branch-003"]


def seed_warehouses(db: Session) -> None:
    """Create MAIN and KITCHEN warehouses for each branch."""
    branch_ids = get_branch_ids(db)

    for branch_id in branch_ids:
        # Check if MAIN warehouse already exists
        main_warehouse = (
            db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == WarehouseType.MAIN,
                Warehouse.is_deleted.is_(False),
            )
            .first()
        )

        if main_warehouse is None:
            main_warehouse = Warehouse(
                id=str(uuid4()),
                branch_id=branch_id,
                name=f"Main Warehouse - {branch_id}",
                warehouse_type=WarehouseType.MAIN,
                parent_warehouse_id=None,
                storage_type="GENERAL",
                location=f"Main storage area for {branch_id}",
                is_default=True,
                is_active=True,
                is_deleted=False,
            )
            db.add(main_warehouse)
            db.flush()
            print(f"Created MAIN warehouse for branch {branch_id}: {main_warehouse.id}")
        else:
            print(f"MAIN warehouse already exists for branch {branch_id}: {main_warehouse.id}")

        # Check if KITCHEN warehouse already exists
        kitchen_warehouse = (
            db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == WarehouseType.KITCHEN,
                Warehouse.is_deleted.is_(False),
            )
            .first()
        )

        if kitchen_warehouse is None:
            kitchen_warehouse = Warehouse(
                id=str(uuid4()),
                branch_id=branch_id,
                name=f"Kitchen Warehouse - {branch_id}",
                warehouse_type=WarehouseType.KITCHEN,
                parent_warehouse_id=main_warehouse.id,
                storage_type="COLD",
                location=f"Kitchen prep area for {branch_id}",
                is_default=False,
                is_active=True,
                is_deleted=False,
            )
            db.add(kitchen_warehouse)
            db.flush()
            print(f"Created KITCHEN warehouse for branch {branch_id}: {kitchen_warehouse.id}")
        else:
            print(
                f"KITCHEN warehouse already exists for branch {branch_id}: {kitchen_warehouse.id}"
            )

    db.commit()
    print("Warehouse hierarchy seeding completed successfully!")


def main() -> None:
    """Main entry point."""
    # Use the same initialization as the app
    init_database()

    from app.core.database import SessionLocal

    with SessionLocal() as db:
        try:
            seed_warehouses(db)
        except Exception as e:
            db.rollback()
            print(f"Error seeding warehouses: {e}", file=sys.stderr)
            sys.exit(1)


if __name__ == "__main__":
    main()
