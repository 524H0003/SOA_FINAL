"""Idempotent demo seeder and live RBAC/functional test runner for soa-final."""

from __future__ import annotations

import argparse
import http.client
import json
import shutil
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import urlsplit

STAFF_EMAILS: tuple[str, ...] = (
    "manager.q1@hotpot.vn",
    "waiter.q1@hotpot.vn",
    "kitchen.q1@hotpot.vn",
)


class ApiSession:
    """Minimal cookie-preserving HTTP client built on stdlib http.client."""

    def __init__(self, base_url: str, timeout: float = 15.0) -> None:
        """Initialize client against gateway base_url."""
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.cookies: dict[str, str] = {}

    def request(
        self,
        method: str,
        path: str,
        payload: dict[str, object] | None = None,
    ) -> tuple[int, str]:
        """Send an HTTP request preserving session cookies and return (status, body)."""
        parsed = urlsplit(f"{self.base_url}{path}")
        conn = (
            http.client.HTTPSConnection(parsed.netloc, timeout=self.timeout)
            if parsed.scheme == "https"
            else http.client.HTTPConnection(parsed.netloc, timeout=self.timeout)
        )
        headers: dict[str, str] = {"Accept": "application/json"}
        if self.cookies:
            headers["Cookie"] = "; ".join(f"{k}={v}" for k, v in self.cookies.items())
        body = json.dumps(payload).encode("utf-8") if payload is not None else None
        if body is not None:
            headers["Content-Type"] = "application/json"
        target = parsed.path + (f"?{parsed.query}" if parsed.query else "")
        try:
            conn.request(method, target or "/", body=body, headers=headers)
            resp = conn.getresponse()
            raw = resp.read().decode("utf-8", errors="replace")
            for header_val in resp.headers.get_all("Set-Cookie", []):
                jar = SimpleCookie()
                jar.load(header_val)
                for key, morsel in jar.items():
                    self.cookies[key] = morsel.value
            return resp.status, raw
        finally:
            conn.close()

    def json(
        self,
        method: str,
        path: str,
        expected: tuple[int, ...],
        payload: dict[str, object] | None = None,
    ) -> object:
        """Execute request, assert expected HTTP status, and decode JSON."""
        status_code, body = self.request(method, path, payload=payload)
        if status_code not in expected:
            raise RuntimeError(f"{method} {path} -> HTTP {status_code}: {body}")
        return json.loads(body) if body else {}

    def login(self, email: str, password: str) -> None:
        """Authenticate user and retain HttpOnly session cookies."""
        self.cookies.clear()
        self.json("POST", "/api/v1/auth/login", (200,), {"email": email, "password": password})

    def login_by_phone(self, phone: str, password: str) -> None:
        """Authenticate user by phone number and retain HttpOnly session cookies."""
        self.cookies.clear()
        self.json("POST", "/api/v1/auth/login", (200,), {"phone": phone, "password": password})


def _emit(ok: bool, label: str, detail: str) -> bool:
    """Print structured PASS/FAIL line to stdout."""
    sys.stdout.write(f"[{'PASS' if ok else 'FAIL'}] {label}: {detail}\n")
    return ok


def _as_list(raw: object) -> list[dict[str, object]]:
    """Extract list of dict rows from list or wrapped list payloads."""
    if isinstance(raw, list):
        return [item for item in raw if isinstance(item, dict)]
    if isinstance(raw, dict):
        for key in ("items", "reviews", "data"):
            if isinstance(raw.get(key), list):
                return [item for item in raw[key] if isinstance(item, dict)]
    return []


def _get_or_create(
    client: ApiSession,
    path: str,
    key: str,
    val: str,
    payload: dict[str, object],
) -> dict[str, object]:
    """Return existing entity matching field or POST to base path idempotently."""
    for row in _as_list(client.json("GET", path, (200,))):
        if row.get(key) == val:
            return row
    create_path = path.split("?", 1)[0]
    created = client.json("POST", create_path, (200, 201), payload)
    if not isinstance(created, dict):
        raise RuntimeError(f"Expected dict from {create_path}")
    return created


def bootstrap_accounts(compose_file: Path, password: str) -> None:
    """Seed the 6 canonical @hotpot.vn demo accounts inside user-auth-service."""
    docker = shutil.which("docker")
    if docker is None or not compose_file.is_file():
        raise RuntimeError(f"Missing docker CLI or compose file: {compose_file}")
    cmd = [docker, "compose", "-f", str(compose_file), "exec", "-T", "user-auth-service"]
    cmd += ["python", "-m", "app.helper", "--seed-demo", "--password", password]
    result = subprocess.run(cmd, capture_output=True, text=True, check=False)  # noqa: S603 - CLI
    if result.returncode != 0:
        raise RuntimeError(f"Account bootstrap failed: {result.stderr.strip()}")
    _emit(True, "Seed 6 @hotpot.vn accounts", "user-auth-service helper ok")


def _seed_restaurant_and_menu(admin: ApiSession) -> tuple[str, str, list[dict[str, object]], str]:
    """Seed brand, branch, staff branch scoping, tables, category, and 3 dishes."""
    rest = _get_or_create(
        admin,
        "/api/v1/restaurants",
        "name",
        "Lau A La Carte",
        {"name": "Lau A La Carte", "description": "Hotpot dining chain"},
    )
    rest_id = str(rest["id"])
    br = _get_or_create(
        admin,
        f"/api/v1/branches?restaurant_id={rest_id}",
        "name",
        "Chi nhanh Quan 1",
        {"restaurant_id": rest_id, "name": "Chi nhanh Quan 1", "address": "123 Le Loi, Q1"},
    )
    br_id = str(br["id"])
    users = _as_list(admin.json("GET", "/api/v1/admin/users", (200,)))
    uids = {str(u.get("email", "")): str(u.get("user_id") or u.get("id") or "") for u in users}
    for email in STAFF_EMAILS:
        if uids.get(email):
            admin.json("PATCH", f"/api/v1/admin/users/{uids[email]}", (200,), {"branch_id": br_id})
    tables = [
        _get_or_create(
            admin,
            f"/api/v1/tables?branch_id={br_id}",
            "table_number",
            num,
            {"branch_id": br_id, "table_number": num, "area_name": area, "capacity": cap},
        )
        for num, area, cap in (("B01", "Tang 1", 4), ("VIP01", "VIP", 8))
    ]
    cat = _get_or_create(
        admin,
        f"/api/v1/categories?restaurant_id={rest_id}",
        "name",
        "Lau & Nhung",
        {"restaurant_id": rest_id, "name": "Lau & Nhung", "display_order": 1},
    )
    dishes = [
        _get_or_create(
            admin,
            f"/api/v1/menu-items?branch_id={br_id}",
            "name",
            name,
            {"category_id": str(cat["id"]), "name": name, "station": st, "price": price},
        )
        for name, st, price in (
            ("Lau Thai Tom Yum", "HOT_POT", "250000"),
            ("Thit Bo My Nhung", "COLD_PREP", "160000"),
            ("Tra Dao Cam Sa", "BAR", "45000"),
        )
    ]
    return br_id, str(tables[0]["id"]), dishes, uids.get("admin@hotpot.vn", "")


def _seed_inventory_and_promo(
    admin: ApiSession,
    marketing: ApiSession,
    br_id: str,
    dishes: list[dict[str, object]],
) -> str:
    """Seed warehouse, ingredients, BOM recipes, supplier, and active voucher campaign."""
    wh: dict[str, object] = {
        "branch_id": br_id,
        "name": "Kho Tong Q1",
        "storage_type": "COLD",
        "is_default": True,
    }
    _get_or_create(admin, f"/api/v1/warehouses?branch_id={br_id}", "name", "Kho Tong Q1", wh)
    expiry = (datetime.now(UTC) + timedelta(days=30)).date().isoformat()
    ings = [
        _get_or_create(
            admin,
            "/api/v1/ingredients",
            "name",
            name,
            {
                "branch_id": br_id,
                "name": name,
                "unit": unit,
                "unit_cost": cost,
                "min_threshold": "5.000",
                "initial_quantity": "100.000",
                "opened_shelf_life_hours": 24,
                "primary_expiry_date": expiry,
            },
        )
        for name, unit, cost in (
            ("Cot Lau Thai", "lit", "65000"),
            ("Ba Chi Bo My", "kg", "280000"),
            ("Dao Ngam", "hop", "90000"),
        )
    ]
    bom_menus = {
        str(r.get("menu_item_id", ""))
        for r in _as_list(admin.json("GET", "/api/v1/recipes", (200,)))
    }
    boms = (("1.000", "lit"), ("0.250", "kg"), ("0.100", "hop"))
    for dish, ing, (qty, unit) in zip(dishes, ings, boms, strict=True):
        if str(dish["id"]) not in bom_menus:
            item = {"ingredient_id": str(ing["id"]), "quantity_per_unit": qty, "unit": unit}
            body: dict[str, object] = {"menu_item_id": str(dish["id"]), "items": [item]}
            admin.json("POST", "/api/v1/recipes", (201,), body)
    sup_payload: dict[str, object] = {
        "name": "Nong San Sach Viet",
        "phone": "0909888777",
        "contract_code": "HD-DEMO-01",
    }
    _get_or_create(admin, "/api/v1/suppliers", "name", "Nong San Sach Viet", sup_payload)
    now = datetime.now(UTC)
    camp_payload: dict[str, object] = {
        "code": "HOTPOT20",
        "name": "Giam 20% khai truong",
        "branch_id": br_id,
        "discount_type": "PERCENT",
        "discount_value": "20",
        "max_discount": "100000",
        "min_order_amount": "150000",
        "starts_at": (now - timedelta(days=1)).isoformat(),
        "ends_at": (now + timedelta(days=30)).isoformat(),
        "usage_limit": 500,
    }
    _get_or_create(marketing, "/api/v1/campaigns", "code", "HOTPOT20", camp_payload)
    ing_id = str(ings[0]["id"])
    _emit(True, "Seed catalog, inventory & promo", f"branch={br_id} ing={ing_id}")
    return ing_id


def run_order_flow(base_url: str, password: str, ids: dict[str, str]) -> bool:
    """Run full order→payment→confirmation flow to trigger business metrics."""
    customer = ApiSession(base_url)
    customer.login("customer@hotpot.vn", password)

    waiter = ApiSession(base_url)
    waiter.login("waiter.q1@hotpot.vn", password)

    branch_id = ids["branch"]
    table_id = ids["table"]
    dishes = _as_list(customer.json("GET", f"/api/v1/menu-items?branch_id={branch_id}", (200,)))
    if len(dishes) < 3:
        _emit(False, "Order flow: need 3 dishes", f"found {len(dishes)}")
        return False

    # 1. Open table session (QR) - waiter has ORDER_CREATE permission
    sess = waiter.json(
        "POST",
        "/api/v1/table-sessions/open",
        (200, 201),
        {"table_id": table_id, "branch_id": branch_id, "idempotent": True},
    )
    qr_token = str(sess.get("qr_token", "")) if isinstance(sess, dict) else ""
    if not qr_token:
        _emit(False, "Order flow: open session", "no qr_token")
        return False
    _emit(True, "Order flow: open session", f"qr_token={qr_token[:12]}...")

    # 2. Add 3 items to order (creates order if order_id not provided)
    # Use waiter (has ORDER_CREATE) with branch_id in body
    order_id = None
    for dish in dishes[:3]:
        item_payload = {
            "session_id": qr_token,
            "branch_id": branch_id,
            "table_id": table_id,
            "menu_item_id": str(dish["id"]),
            "quantity": 1,
        }
        if order_id:
            item_payload["order_id"] = order_id
        item_resp = waiter.json("POST", "/api/v1/orders/items", (200, 201), item_payload)
        if isinstance(item_resp, dict):
            order_id = str(item_resp.get("order_id") or item_resp.get("id") or "")
    if not order_id:
        _emit(False, "Order flow: add items", "no order_id returned")
        return False
    _emit(True, "Order flow: add items", f"order_id={order_id}")

    # 3. Finalize quote (lock inventory/voucher holds) - customer with QR token
    quote_resp = customer.json(
        "POST",
        "/api/v1/orders/quote",
        (200,),
        {"order_id": order_id, "voucher_code": "HOTPOT20"},
    )
    if not isinstance(quote_resp, dict):
        _emit(False, "Order flow: quote", "invalid response")
        return False
    quote_version = int(quote_resp.get("quote_version", 1))
    _emit(True, "Order flow: quote", f"version={quote_version}")

    # 4. Create payment attempt (locks order for payment) - customer with QR token
    pay_resp = customer.json(
        "POST",
        "/api/v1/payments/attempts",
        (200, 201),
        {"order_id": order_id, "method": "CASH", "tip_amount": "0"},
    )
    if not isinstance(pay_resp, dict):
        _emit(False, "Order flow: create attempt", "invalid response")
        return False
    attempt_id = str(pay_resp.get("id") or "")
    if not attempt_id:
        _emit(False, "Order flow: create attempt", "no attempt_id")
        return False
    _emit(True, "Order flow: create attempt", f"attempt_id={attempt_id}")

    # 5. Confirm cash payment (staff with PAYMENT_MAN permission)
    cash_resp = waiter.json(
        "POST",
        "/api/v1/payments/cash",
        (200,),
        {"attempt_id": attempt_id, "cash_received": "500000"},
    )
    if not isinstance(cash_resp, dict):
        _emit(False, "Order flow: confirm cash", "invalid response")
        return False
    _emit(True, "Order flow: confirm cash", f"status={cash_resp.get('status')}")

    # 6. Finalize payment result as SUCCEEDED (staff with PAYMENT_MAN)
    result_resp = waiter.json(
        "POST",
        "/api/v1/payments/results",
        (200,),
        {
            "attempt_id": attempt_id,
            "status": "SUCCEEDED",
            "gateway_ref": f"demo-{attempt_id}",
            "amount_received": "500000",
            "currency": "VND",
            "verified_by": "staff_manual",
        },
    )
    if not isinstance(result_resp, dict):
        _emit(False, "Order flow: confirm result", "invalid response")
        return False
    _emit(True, "Order flow: confirm result", f"status={result_resp.get('status')}")

    # Give workers time to process events and emit metrics
    import time
    time.sleep(3)

    return True


def run_functional_tests(base_url: str, password: str, ids: dict[str, str]) -> bool:
    """Run live 16-bit RBAC, fail-closed webhook, and core UC functional tests."""
    waiter, manager, admin, public = (ApiSession(base_url) for _ in range(4))
    waiter.login("waiter.q1@hotpot.vn", password)
    manager.login("manager.q1@hotpot.vn", password)
    admin.login("admin@hotpot.vn", password)
    sepay: dict[str, object] = {
        "id": 99001,
        "gateway": "MBBank",
        "transactionDate": "2026-11-29 00:00:00",
        "accountNumber": "0001234567",
        "content": "TEST",
        "transferType": "in",
        "transferAmount": 1000,
    }
    s1, _ = waiter.request("GET", "/api/v1/admin/users")
    s2, _ = manager.request("PATCH", f"/api/v1/ingredients/{ids['ing']}/price", {"unit_cost": 1})
    s3, _ = admin.request("DELETE", f"/api/v1/admin/users/{ids['admin']}")
    s4, _ = public.request("POST", "/api/v1/payments/webhooks/sepay", sepay)
    checks = [
        _emit(s1 == 403, "RBAC-01 waiter -> users", str(s1)),
        _emit(s2 == 403, "RBAC-02 manager -> price", str(s2)),
        _emit(s3 == 403, "RBAC-03 self-delete", str(s3)),
        _emit(s4 == 401, "SEC-01 SePay webhook", str(s4)),
    ]
    br_id = ids["branch"]
    sess = waiter.json(
        "POST",
        "/api/v1/table-sessions/open",
        (200, 201),
        {"table_id": ids["table"], "branch_id": br_id, "idempotent": True},
    )
    qr = str(sess.get("qr_token", "")) if isinstance(sess, dict) else ""
    menu = _as_list(public.json("GET", f"/api/v1/menu-items?branch_id={br_id}", (200,)))
    call = public.json(
        "POST", "/api/v1/service-calls", (201,), {"qr_token": qr, "request_type": "REFILL"}
    )
    call_id = str(call.get("id", "")) if isinstance(call, dict) else ""
    res_call = waiter.json("PATCH", f"/api/v1/service-calls/{call_id}/resolve", (200,))
    rev_body: dict[str, object] = {
        "branch_id": br_id,
        "table_number": "B01",
        "rating": 5,
        "topic": "Food",
        "comment": "Great!",
    }
    rev = public.json("POST", "/api/v1/reviews", (201,), rev_body)
    s_mat, _ = manager.request("GET", f"/api/v1/reports/revenue-cost-matrix?branch_id={br_id}")
    s_tip, _ = manager.request("GET", f"/api/v1/payments/tips?branch_id={br_id}")
    ok_call = isinstance(res_call, dict) and res_call.get("resolved") is True
    ok_rep = s_mat == 200 and s_tip == 200
    checks += [
        _emit(bool(qr), "UC-010 open session", f"qr_token={qr[:12]}..."),
        _emit(len(menu) >= 3, "UC-006 public menu", f"count={len(menu)}"),
        _emit(ok_call, "UC-043 service call", "resolved"),
        _emit(isinstance(rev, dict) and bool(rev.get("id")), "UC-041 review", "HTTP 201"),
        _emit(ok_rep, "UC-040 & BR-023", f"{s_mat}/{s_tip}"),
    ]
    return all(checks)


def main(argv: list[str] | None = None) -> int:
    """Seed demo environment and execute live functional verification suite."""
    compose = Path("services/docker-compose.yml")
    if not compose.is_file():
        compose = Path("SOA_FINAL/services/docker-compose.yml")
    parser = argparse.ArgumentParser(description="Seed demo accounts/data and run live tests.")
    parser.add_argument("--base-url", default="http://localhost")
    parser.add_argument("--password", default="DemoPass123!")
    parser.add_argument("--compose-file", default=str(compose))
    parser.add_argument("--skip-bootstrap-accounts", action="store_true")
    parser.add_argument("--skip-tests", action="store_true")
    parser.add_argument("--skip-order-flow", action="store_true")
    args = parser.parse_args(argv)

    if not args.skip_bootstrap_accounts:
        bootstrap_accounts(Path(args.compose_file), args.password)
    admin, marketing = ApiSession(args.base_url), ApiSession(args.base_url)
    admin.login("admin@hotpot.vn", args.password)
    marketing.login("marketing@hotpot.vn", args.password)
    branch_id, table_id, dishes, admin_id = _seed_restaurant_and_menu(admin)
    ing_id = _seed_inventory_and_promo(admin, marketing, branch_id, dishes)
    ids = {"branch": branch_id, "table": table_id, "ing": ing_id, "admin": admin_id}
    ok = True
    if not args.skip_order_flow:
        ok = run_order_flow(args.base_url, args.password, ids) and ok
    if not args.skip_tests:
        ok = run_functional_tests(args.base_url, args.password, ids) and ok
    sys.stdout.write(f"Demo login password: {args.password} | Branch ID: {branch_id}\n")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
