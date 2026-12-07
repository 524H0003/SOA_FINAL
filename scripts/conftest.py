"""Pytest fixtures and markers for the SOA_FINAL end-to-end suite.

The suite seeds a demo restaurant, menu, inventory and promotions once per
session and then shares the resulting :class:`~e2e_support.E2ETestContext`
with every ``test_e2e_*.py`` module.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from e2e_support import E2ETestContext  # noqa: E402
from seed_and_test_demo import (  # noqa: E402
    ApiSession,
    _seed_inventory_and_shelf_life,
    _seed_promotions_and_reviews,
    _seed_restaurant_and_menu,
    bootstrap_accounts,
)


def pytest_configure(config: pytest.Config) -> None:
    """Register custom markers."""
    config.addinivalue_line("markers", "e2e: end-to-end tests against live stack")
    config.addinivalue_line("markers", "seed: data seeding tests")
    config.addinivalue_line("markers", "order: order flow tests")
    config.addinivalue_line("markers", "rbac: RBAC permission tests")
    config.addinivalue_line("markers", "security: security tests")
    config.addinivalue_line("markers", "uc: use case functional tests")


@pytest.fixture(scope="session")
def e2e_context() -> E2ETestContext:
    """Create and return E2E test context with seeded data."""
    base_url = os.environ.get("E2E_BASE_URL", "http://localhost")
    password = os.environ.get("E2E_PASSWORD", "DemoPass123!")
    compose_file = Path(os.environ.get("E2E_COMPOSE_FILE", "services/docker-compose.yml"))
    skip_seed = os.environ.get("E2E_SKIP_SEED", "0") == "1"

    ctx = E2ETestContext(base_url, password, compose_file)

    # Bootstrap accounts if not skipped
    if not skip_seed:
        bootstrap_accounts(compose_file, password)

    # Create API sessions
    ctx.admin = ApiSession(base_url)
    ctx.admin.login("admin@hotpot.vn", password)

    ctx.marketing = ApiSession(base_url)
    ctx.marketing.login("marketing@hotpot.vn", password)

    # Seed restaurant and menu
    ctx.branch_id, ctx.tables, ctx.dish_by_name, ctx.admin_id = _seed_restaurant_and_menu(ctx.admin)

    ctx.manager = ApiSession(base_url)
    ctx.manager.login("manager.q1@hotpot.vn", password)

    # Seed inventory and shelf life
    ctx.ing_id = _seed_inventory_and_shelf_life(ctx.manager, ctx.admin, ctx.branch_id, ctx.dish_by_name)

    # Seed promotions and reviews
    ctx.public = ApiSession(base_url)
    _seed_promotions_and_reviews(ctx.marketing, ctx.public, ctx.manager, ctx.branch_id)

    # Create remaining sessions
    ctx.waiter = ApiSession(base_url)
    ctx.waiter.login("waiter.q1@hotpot.vn", password)

    ctx.kitchen = ApiSession(base_url)
    ctx.kitchen.login("kitchen.q1@hotpot.vn", password)

    return ctx
