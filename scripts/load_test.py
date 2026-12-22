#!/usr/bin/env python3
"""
Load test script for SOA_FINAL using locust.
Tests 50-100 concurrent users, verifies p95 < 500ms per NFR-001.

Usage:
    # Install locust first: pip install locust
    # Run headless: locust -f scripts/load_test.py --headless -u 50 -r 10 -t 60s --host http://localhost
    # Run with UI: locust -f scripts/load_test.py --host http://localhost
"""

from locust import HttpUser, task, between, events
from locust.env import Environment
from locust.stats import stats_printer, stats_history
from locust.log import setup_logging
import gevent
import time
import json
import os
import sys
import random
import threading
from datetime import date, timedelta
from typing import Dict, List, Any
from http.cookiejar import CookieJar
import requests

# Shared authentication cache - pre-login once per role
_auth_cache: Dict[str, Dict[str, Any]] = {}
_auth_lock = threading.Lock()

def _pre_authenticate(host: str, password: str, branch_id: str):
    """Pre-authenticate all roles once at test start."""
    global _auth_cache
    
    roles = {
        "waiter": "waiter.q1@hotpot.vn",
        "customer": "customer@hotpot.vn",
        "manager": "manager.q1@hotpot.vn",
        "kitchen": "kitchen.q1@hotpot.vn",
    }
    
    for role, email in roles.items():
        session = requests.Session()
        resp = session.post(
            f"{host}/api/v1/auth/login",
            json={"email": email, "password": password},
            timeout=10
        )
        if resp.status_code == 200:
            # Get catalogue data
            items_resp = session.get(f"{host}/api/v1/menu-items?branch_id={branch_id}", timeout=10)
            tables_resp = session.get(f"{host}/api/v1/tables?branch_id={branch_id}", timeout=10)
            
            menu_items = []
            if items_resp.status_code == 200:
                items = items_resp.json()
                if isinstance(items, list):
                    menu_items = [i for i in items if i.get("is_available")]
            
            tables = []
            if tables_resp.status_code == 200:
                tables_data = tables_resp.json()
                if isinstance(tables_data, list):
                    tables = [t for t in tables_data if t.get("status") == "AVAILABLE"]
            
            # Extract cookies as dict
            cookies_dict = {}
            for cookie in session.cookies:
                cookies_dict[cookie.name] = cookie.value
            
            with _auth_lock:
                _auth_cache[role] = {
                    "cookies": cookies_dict,
                    "menu_items": menu_items,
                    "tables": tables,
                }
            print(f"Pre-authenticated {role} ({email}) - {len(menu_items)} menu items, {len(tables)} tables")

class SharedCookieJar(CookieJar):
    """CookieJar that delegates to a shared dict."""
    def __init__(self, shared_cookies: Dict[str, str]):
        super().__init__()
        self._shared = shared_cookies
        # Populate from shared
        for name, value in shared_cookies.items():
            self.set_cookie(requests.cookies.create_cookie(name=name, value=value))
    
    def set_cookie(self, cookie, *args, **kwargs):
        # Update shared dict
        self._shared[cookie.name] = cookie.value
        super().set_cookie(cookie, *args, **kwargs)
    
    def clear(self, *args, **kwargs):
        # Don't clear shared cookies
        pass

class SOAUser(HttpUser):
    """Simulated user performing typical restaurant operations."""

    wait_time = between(1, 3)  # Think time between requests

    def on_start(self):
        """Use pre-authenticated session for this role."""
        self.password = os.getenv("E2E_PASSWORD", "DemoPass123!")
        self.branch_id = os.getenv("E2E_BRANCH_ID", "456896d2-abf7-4797-b4fb-62edc65818d0")

        # Randomly assign role (weighted towards waiter/customer)
        role = random.choices(
            ["waiter", "customer", "manager", "kitchen"],
            weights=[40, 30, 20, 10]
        )[0]

        # Get pre-authenticated session
        with _auth_lock:
            auth_data = _auth_cache.get(role, {})
        
        if auth_data:
            # Replace client's cookie jar with shared one
            shared_cookies = auth_data.get("cookies", {}).copy()
            self.client.cookies = SharedCookieJar(shared_cookies)
            self.menu_items = auth_data.get("menu_items", [])
            self.tables = auth_data.get("tables", [])
        else:
            # Fallback: login manually (shouldn't happen)
            self._login_fallback(role)
            self.menu_items = []
            self.tables = []
            self._cache_catalogue()
        
        self.role = role

    def _login_fallback(self, role: str):
        """Fallback login if pre-auth failed."""
        emails = {
            "waiter": "waiter.q1@hotpot.vn",
            "customer": "customer@hotpot.vn",
            "manager": "manager.q1@hotpot.vn",
            "kitchen": "kitchen.q1@hotpot.vn",
        }
        self.client.cookies.clear()
        self.client.post("/api/v1/auth/login", json={"email": emails[role], "password": self.password})

    def _cache_catalogue(self):
        """Cache menu items and tables for order operations."""
        try:
            items_resp = self.client.get(f"/api/v1/menu-items?branch_id={self.branch_id}")
            if items_resp.status_code == 200:
                items = items_resp.json()
                if isinstance(items, list):
                    self.menu_items = [i for i in items if i.get("is_available")]

            tables_resp = self.client.get(f"/api/v1/tables?branch_id={self.branch_id}")
            if tables_resp.status_code == 200:
                tables = tables_resp.json()
                if isinstance(tables, list):
                    self.tables = [t for t in tables if t.get("status") == "AVAILABLE"]
        except Exception:
            pass

    @task(10)
    def view_public_menu(self):
        """TC-009: Public menu access (no auth needed for public)."""
        self.client.get(f"/api/v1/menu-items?branch_id={self.branch_id}")

    @task(5)
    def view_profile(self):
        """TC-006: User profile access."""
        self.client.get("/api/v1/users/me")

    @task(20)
    def waiter_order_flow(self):
        """TC-012..TC-018: Complete order flow (waiter only)."""
        if self.role != "waiter" or not self.menu_items or not self.tables:
            return

        table = random.choice(self.tables)
        table_id = table["id"]

        # Open session
        session_resp = self.client.post(
            "/api/v1/table-sessions/open",
            json={"table_id": table_id, "branch_id": self.branch_id, "idempotent": True}
        )
        if session_resp.status_code not in (200, 201):
            return
        session = session_resp.json()
        session_id = session.get("id")
        if not session_id:
            return

        # Add 1-3 items
        for _ in range(random.randint(1, 3)):
            dish = random.choice(self.menu_items)
            self.client.post(
                "/api/v1/orders/items",
                json={
                    "session_id": session_id,
                    "branch_id": self.branch_id,
                    "table_id": table_id,
                    "menu_item_id": dish["id"],
                    "quantity": random.randint(1, 2),
                }
            )

        # Quote
        orders_resp = self.client.get(f"/api/v1/orders?session_id={session_id}")
        if orders_resp.status_code == 200:
            orders = orders_resp.json()
            if orders and isinstance(orders, list):
                order_id = orders[0].get("id")
                if order_id:
                    self.client.post(
                        "/api/v1/orders/quote",
                        json={"order_id": order_id, "voucher_code": "HOTPOT20"},
                        headers={"Idempotency-Key": f"load-{order_id}-{time.time()}"}
                    )

        # Close session (may fail if orders not paid)
        self.client.post("/api/v1/table-sessions/close", json={"session_id": session_id})

    @task(15)
    def customer_service_call(self):
        """TC-047: Customer service call from QR session."""
        if self.role != "customer" or not self.tables:
            return

        table = random.choice(self.tables)
        table_id = table["id"]

        # Need a session with QR token - use public to open
        public_client = self.client.__class__(self.client.base_url)
        public_client.cookies.clear()
        session_resp = public_client.post(
            "/api/v1/table-sessions/open",
            json={"table_id": table_id, "branch_id": self.branch_id, "idempotent": True}
        )
        if session_resp.status_code not in (200, 201):
            return
        session = session_resp.json()
        qr_token = session.get("qr_token")
        if not qr_token:
            return

        # Create service call
        public_client.post(
            "/api/v1/service-calls",
            json={"qr_token": qr_token, "request_type": random.choice(["REFILL", "ORDER", "BILL", "OTHER"])}
        )

    @task(5)
    def manager_reports(self):
        """TC-041..TC-045: Manager views reports."""
        if self.role != "manager":
            return

        today = date.today()
        from_date = (today - timedelta(days=7)).isoformat()
        to_date = today.isoformat()

        self.client.get(f"/api/v1/reports/revenue-cost-matrix?branch_id={self.branch_id}&from={from_date}&to={to_date}")
        self.client.get(f"/api/v1/payments/tips?branch_id={self.branch_id}")
        self.client.get(f"/api/v1/reviews?branch_id={self.branch_id}")

    @task(5)
    def kitchen_kds(self):
        """TC-018: Kitchen views KDS orders."""
        if self.role != "kitchen":
            return

        self.client.get(f"/api/v1/orders/kitchen?branch_id={self.branch_id}&station=HOT_POT")
        self.client.get(f"/api/v1/orders/kitchen?branch_id={self.branch_id}&station=COLD_PREP")
        self.client.get(f"/api/v1/orders/kitchen?branch_id={self.branch_id}&station=BAR")

    @task(3)
    def inventory_check(self):
        """TC-022: Manager checks stock levels."""
        if self.role != "manager":
            return

        self.client.get(f"/api/v1/stock?branch_id={self.branch_id}")
        self.client.get(f"/api/v1/ingredients?branch_id={self.branch_id}")

    @task(2)
    def shelf_life_labels(self):
        """TC-049: Kitchen checks shelf-life items."""
        if self.role != "kitchen":
            return

        self.client.get(f"/api/v1/shelf-life/items?branch_id={self.branch_id}")

# Custom event handlers for reporting
@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    print(f"\n{'='*60}")
    print(f"LOAD TEST COMPLETED")
    print(f"{'='*60}")

    # Print summary stats
    stats = environment.stats
    print(f"\nOverall Stats:")
    print(f"  Total Requests: {stats.total.num_requests}")
    print(f"  Failures: {stats.total.num_failures}")
    print(f"  Median Response: {stats.total.median_response_time:.0f}ms")
    print(f"  Avg Response: {stats.total.avg_response_time:.0f}ms")
    print(f"  95th Percentile: {stats.total.get_response_time_percentile(0.95):.0f}ms")
    print(f"  99th Percentile: {stats.total.get_response_time_percentile(0.99):.0f}ms")
    print(f"  Max Response: {stats.total.max_response_time:.0f}ms")
    print(f"  RPS: {stats.total.total_rps:.2f}")

    # Check SLA
    p95 = stats.total.get_response_time_percentile(0.95)
    if p95 < 500:
        print(f"\n✅ SLA PASSED: p95 ({p95:.0f}ms) < 500ms")
        sys.exit(0)
    else:
        print(f"\n❌ SLA FAILED: p95 ({p95:.0f}ms) >= 500ms")
        sys.exit(1)

def run_load_test(host="http://localhost", users=50, spawn_rate=10, duration=60):
    """Run load test programmatically."""
    setup_logging("INFO", None)

    # Pre-authenticate BEFORE creating environment
    password = os.getenv("E2E_PASSWORD", "DemoPass123!")
    branch_id = os.getenv("E2E_BRANCH_ID", "456896d2-abf7-4797-b4fb-62edc65818d0")
    print(f"\n{'='*60}")
    print(f"LOAD TEST STARTED")
    print(f"Target: {host}")
    print(f"Users: {users}")
    print(f"{'='*60}\n")
    _pre_authenticate(host, password, branch_id)

    env = Environment(user_classes=[SOAUser], host=host)
    env.create_local_runner()

    # Start stats printer
    gevent.spawn(stats_printer(env.stats))
    gevent.spawn(stats_history, env.runner)

    # Start test
    env.runner.start(users, spawn_rate=spawn_rate)
    print(f"Started {users} users at {spawn_rate} users/sec")

    # Run for duration
    gevent.sleep(duration)

    # Stop
    env.runner.quit()
    gevent.sleep(1)  # Allow final stats to print

    # Manually check SLA (test_stop event doesn't fire in programmatic mode)
    stats = env.stats
    print(f"\n{'='*60}")
    print(f"LOAD TEST COMPLETED")
    print(f"{'='*60}")

    print(f"\nOverall Stats:")
    print(f"  Total Requests: {stats.total.num_requests}")
    print(f"  Failures: {stats.total.num_failures}")
    print(f"  Median Response: {stats.total.median_response_time:.0f}ms")
    print(f"  Avg Response: {stats.total.avg_response_time:.0f}ms")
    print(f"  95th Percentile: {stats.total.get_response_time_percentile(0.95):.0f}ms")
    print(f"  99th Percentile: {stats.total.get_response_time_percentile(0.99):.0f}ms")
    print(f"  Max Response: {stats.total.max_response_time:.0f}ms")
    print(f"  RPS: {stats.total.total_rps:.2f}")

    # Check SLA
    p95 = stats.total.get_response_time_percentile(0.95)
    if p95 < 500:
        print(f"\n✅ SLA PASSED: p95 ({p95:.0f}ms) < 500ms")
        return 0
    else:
        print(f"\n❌ SLA FAILED: p95 ({p95:.0f}ms) >= 500ms")
        return 1

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="SOA_FINAL Load Test")
    parser.add_argument("--host", default="http://localhost", help="Target host")
    parser.add_argument("-u", "--users", type=int, default=50, help="Number of concurrent users")
    parser.add_argument("-r", "--spawn-rate", type=int, default=10, help="Users per second to spawn")
    parser.add_argument("-t", "--duration", type=int, default=60, help="Test duration in seconds")
    parser.add_argument("--password", default="DemoPass123!", help="Demo password")
    parser.add_argument("--branch-id", default="456896d2-abf7-4797-b4fb-62edc65818d0", help="Branch ID")

    args = parser.parse_args()

    os.environ["E2E_PASSWORD"] = args.password
    os.environ["E2E_BRANCH_ID"] = args.branch_id

    exit_code = run_load_test(args.host, args.users, args.spawn_rate, args.duration)
    sys.exit(exit_code)