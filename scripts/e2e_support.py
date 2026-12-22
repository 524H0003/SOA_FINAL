"""Shared state for the SOA_FINAL end-to-end pytest suite.

Keeps the seeded session context in one place so that the individual test
modules (``test_e2e_*.py``) stay small and focused on a single domain.
"""

from __future__ import annotations

import sys
from pathlib import Path

# Add scripts directory to path so ``seed_and_test_demo`` is importable when the
# modules are collected directly by pytest.
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from seed_and_test_demo import ApiSession  # noqa: E402


class E2ETestContext:
    """Holds shared state for E2E test session."""

    def __init__(self, base_url: str, password: str, compose_file: Path):
        self.base_url = base_url
        self.password = password
        self.compose_file = compose_file
        self.branch_id: str = ""
        self.tables: list[dict] = []
        self.dish_by_name: dict[str, dict] = {}
        self.admin_id: str = ""
        self.ing_id: str = ""
        self.admin: ApiSession | None = None
        self.manager: ApiSession | None = None
        self.waiter: ApiSession | None = None
        self.kitchen: ApiSession | None = None
        self.marketing: ApiSession | None = None
        self.public: ApiSession | None = None
