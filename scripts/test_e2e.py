"""E2E runner for SOA_FINAL - executes the ``test_e2e_*.py`` modules.

The suite used to live in this single file. It is now split by domain so each
module stays maintainable:

* ``test_e2e_auth.py``            accounts, auth, RBAC basics, catalogue (TC-002..TC-011)
* ``test_e2e_order_flow.py``      table session, cart, quote, KDS (TC-012..TC-018)
* ``test_e2e_inventory.py``       stock, receipts, holds, stocktakes (TC-019..TC-025)
* ``test_e2e_payments.py``        payment lock, cash, session payment (TC-026..TC-048)
* ``test_e2e_promotions.py``      campaigns, vouchers, reports (TC-032..TC-035)
* ``test_e2e_security.py``        RBAC scope, idempotency, soft delete (TC-036..TC-040)
* ``test_e2e_reporting.py``       revenue/cost, tip fund, reviews (TC-041..TC-044)
* ``test_e2e_procurement.py``     suppliers and purchase orders (TC-046)
* ``test_e2e_service_calls.py``   waiter/customer service calls (TC-047)
* ``test_e2e_shelf_life.py``      shelf-life labels and disposal (TC-049)
* ``test_e2e_warehouse.py``       MAIN/KITCHEN hierarchy and transfer (TC-050..TC-051)
* ``test_e2e_traceability.py``    order to supplier traceability, KITCHEN rule (TC-052..TC-053)

Shared fixtures live in ``scripts/conftest.py``; the session state object lives
in ``scripts/e2e_support.py``.

This runner keeps the historical CLI so CI can keep calling
``python scripts/test_e2e.py --base-url ... -v``.
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

import pytest

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))


def _test_modules() -> list[str]:
    """Return the sorted list of E2E test modules to collect."""
    return [str(path) for path in sorted(SCRIPTS_DIR.glob("test_e2e_*.py"))]


def main() -> int:
    """Run E2E tests with pytest."""
    parser = argparse.ArgumentParser(description="Run E2E tests against live SOA_FINAL stack")
    parser.add_argument("--base-url", default="http://localhost", help="API gateway base URL")
    parser.add_argument("--password", default="DemoPass123!", help="Demo account password")
    parser.add_argument("--compose-file", default="services/docker-compose.yml", help="Docker compose file")
    parser.add_argument("--skip-seed", action="store_true", help="Skip data seeding")
    parser.add_argument("-v", "--verbose", action="store_true", help="Verbose output")
    parser.add_argument("-k", "--keyword", help="Run tests matching keyword")
    parser.add_argument("--tb", default="short", help="Traceback style (short, long, line, native)")
    args, pytest_args = parser.parse_known_args()

    # Set environment variables for pytest fixtures
    os.environ["E2E_BASE_URL"] = args.base_url
    os.environ["E2E_PASSWORD"] = args.password
    os.environ["E2E_COMPOSE_FILE"] = str(args.compose_file)
    os.environ["E2E_SKIP_SEED"] = "1" if args.skip_seed else "0"

    # Build pytest arguments
    pytest_argv = [
        *_test_modules(),
        f"--tb={args.tb}",
    ]

    if args.verbose:
        pytest_argv.append("-v")

    if args.keyword:
        pytest_argv.extend(["-k", args.keyword])

    # Add any additional pytest args
    pytest_argv.extend(pytest_args)

    # Run pytest
    return pytest.main(pytest_argv)


if __name__ == "__main__":
    raise SystemExit(main())
