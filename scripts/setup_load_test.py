#!/usr/bin/env python3
"""
Setup script for load test - creates all necessary data for CI/CD.
This script can be run independently before load tests to ensure
the environment has all required data (restaurant, branch, users, menu, inventory, etc.)
"""

import argparse
import sys
from pathlib import Path

# Add scripts to path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from seed_and_test_demo import (
    ApiSession,
    bootstrap_accounts,
    _seed_restaurant_and_menu,
    _seed_inventory_and_shelf_life,
    _seed_promotions_and_reviews,
    DEMO_LOGIN_ACCOUNTS,
)


def setup_load_test_environment(base_url: str, password: str, compose_file: str) -> dict:
    """
    Set up the complete environment for load testing.
    Returns dict with branch_id and other useful IDs.
    """
    print(f"\n{'='*60}")
    print(f"SETTING UP LOAD TEST ENVIRONMENT")
    print(f"Target: {base_url}")
    print(f"{'='*60}\n")

    # 1. Bootstrap accounts
    print("Step 1: Bootstrapping demo accounts...")
    bootstrap_accounts(Path(compose_file), password)
    print("✅ Accounts created")

    # 2. Create admin session and seed restaurant/menu
    print("\nStep 2: Seeding restaurant, branches, tables, categories, dishes...")
    admin = ApiSession(base_url)
    admin.login("admin@hotpot.vn", password)

    branch_id, tables, dish_by_name, admin_id = _seed_restaurant_and_menu(admin)
    print(f"✅ Restaurant seeded - Branch ID: {branch_id}")
    print(f"   Tables: {len(tables)}")
    print(f"   Dishes: {len(dish_by_name)}")

    # 3. Seed inventory and shelf life
    print("\nStep 3: Seeding inventory and shelf life...")
    manager = ApiSession(base_url)
    manager.login("manager.q1@hotpot.vn", password)

    ing_id = _seed_inventory_and_shelf_life(manager, admin, branch_id, dish_by_name)
    print(f"✅ Inventory seeded - Ingredient ID: {ing_id}")

    # 4. Seed promotions and reviews
    print("\nStep 4: Seeding promotions and reviews...")
    marketing = ApiSession(base_url)
    marketing.login("marketing@hotpot.vn", password)

    public = ApiSession(base_url)
    _seed_promotions_and_reviews(marketing, public, manager, branch_id)
    print("✅ Promotions and reviews seeded")

    # 5. Verify all demo accounts can login
    print("\nStep 5: Verifying demo accounts...")
    for role_name, email in DEMO_LOGIN_ACCOUNTS:
        session = ApiSession(base_url)
        try:
            session.login(email, password)
            print(f"  ✅ {role_name:<15} {email}")
        except Exception as e:
            print(f"  ❌ {role_name:<15} {email} - {e}")

    print(f"\n{'='*60}")
    print(f"SETUP COMPLETE")
    print(f"Branch ID: {branch_id}")
    print(f"Password: {password}")
    print(f"{'='*60}\n")

    return {
        "branch_id": branch_id,
        "password": password,
        "tables": tables,
        "dishes": dish_by_name,
        "ingredient_id": ing_id,
        "admin_id": admin_id,
    }


def main():
    parser = argparse.ArgumentParser(description="Setup environment for load testing")
    parser.add_argument("--base-url", default="http://localhost", help="Target base URL")
    parser.add_argument("--password", default="DemoPass123!", help="Demo password")
    parser.add_argument("--compose-file", default="services/docker-compose.yml", help="Docker compose file path")
    parser.add_argument("--output", help="Output file to save environment info (JSON)")

    args = parser.parse_args()

    try:
        env_info = setup_load_test_environment(args.base_url, args.password, args.compose_file)

        if args.output:
            import json
            with open(args.output, "w") as f:
                json.dump(env_info, f, indent=2, default=str)
            print(f"Environment info saved to {args.output}")

        return 0
    except Exception as e:
        print(f"\n❌ SETUP FAILED: {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    sys.exit(main())