"""Idempotent demo seeder and live RBAC/functional E2E test runner for soa-final."""

from __future__ import annotations

import argparse
import http.client
import json
import shutil
import subprocess
import sys
import time
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import urlsplit
from uuid import uuid4

if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from seed_catalog_data import (  # noqa: E402
    BOM_SPECS,
    DISH_SPECS,
    ING_SPECS,
    REVIEW_SPECS,
    build_campaign_specs,
)

STAFF_EMAILS: tuple[str, ...] = (
    "manager.q1@hotpot.vn",
    "waiter.q1@hotpot.vn",
    "kitchen.q1@hotpot.vn",
)

DEMO_LOGIN_ACCOUNTS: tuple[tuple[str, str], ...] = (
    ("IT_ADMIN", "admin@hotpot.vn"),
    ("MANAGER", "manager.q1@hotpot.vn"),
    ("WAITER_CASHIER", "waiter.q1@hotpot.vn"),
    ("KITCHEN_KDS", "kitchen.q1@hotpot.vn"),
    ("MARKETING", "marketing@hotpot.vn"),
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
        payload: dict[str, object] | list[object] | None = None,
        headers: dict[str, str] | None = None,
    ) -> tuple[int, str]:
        """Send an HTTP request preserving session cookies and return (status, body)."""
        parsed = urlsplit(f"{self.base_url}{path}")
        conn = (
            http.client.HTTPSConnection(parsed.netloc, timeout=self.timeout)
            if parsed.scheme == "https"
            else http.client.HTTPConnection(parsed.netloc, timeout=self.timeout)
        )
        request_headers: dict[str, str] = {"Accept": "application/json"}
        if headers:
            request_headers.update(headers)
        if self.cookies:
            request_headers["Cookie"] = "; ".join(f"{k}={v}" for k, v in self.cookies.items())
        body = json.dumps(payload).encode("utf-8") if payload is not None else None
        if body is not None:
            request_headers["Content-Type"] = "application/json"
        target = parsed.path + (f"?{parsed.query}" if parsed.query else "")
        try:
            conn.request(method, target or "/", body=body, headers=request_headers)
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
        payload: dict[str, object] | list[object] | None = None,
        headers: dict[str, str] | None = None,
    ) -> object:
        """Execute request, assert expected HTTP status, and decode JSON."""
        status_code, body = self.request(method, path, payload=payload, headers=headers)
        if status_code not in expected:
            raise RuntimeError(f"{method} {path} -> HTTP {status_code}: {body}")
        return json.loads(body) if body else {}

    def login(self, email: str, password: str) -> None:
        """Authenticate user and retain HttpOnly session cookies."""
        self.cookies.clear()
        self.json("POST", "/api/v1/auth/login", (200,), {"email": email, "password": password})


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


def _seed_restaurant_and_menu(
    admin: ApiSession,
) -> tuple[str, list[dict[str, object]], dict[str, dict[str, object]], str]:
    """Seed brand, 2 branches, staff branch scoping, 6 tables, 4 categories, and 8 dishes."""
    rest = _get_or_create(
        admin,
        "/api/v1/restaurants",
        "name",
        "Lau A La Carte",
        {"name": "Lau A La Carte", "description": "Hotpot dining chain"},
    )
    rest_id = str(rest["id"])
    br1 = _get_or_create(
        admin,
        f"/api/v1/branches?restaurant_id={rest_id}",
        "name",
        "Nhà hàng Lẩu À la carte",
        {"restaurant_id": rest_id, "name": "Nhà hàng Lẩu À la carte", "address": "123 Lê Lợi, TP.HCM"},
    )
    br_id = str(br1["id"])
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
        for num, area, cap in (
            ("B01", "Tầng 1", 4),
            ("B02", "Tầng 1", 4),
            ("B03", "Tầng 1", 4),
            ("B04", "Tầng 2", 6),
            ("B05", "Tầng 2", 6),
            ("VIP01", "VIP", 8),
        )
    ]

    cat_names = ("Nước Lẩu", "Thịt", "Hải Sản", "Rau & Nấm", "Đồ ăn kèm", "Đồ Uống")
    cats: dict[str, str] = {}
    for idx, cat_name in enumerate(cat_names, start=1):
        cat = _get_or_create(
            admin,
            f"/api/v1/categories?restaurant_id={rest_id}",
            "name",
            cat_name,
            {"restaurant_id": rest_id, "name": cat_name, "display_order": idx},
        )
        cats[cat_name] = str(cat["id"])

    existing_dishes = _as_list(admin.json("GET", f"/api/v1/menu-items?branch_id={br_id}", (200,)))
    existing_by_name = {str(d.get("name", "")): d for d in existing_dishes}
    dish_by_name: dict[str, dict[str, object]] = {}
    for spec in DISH_SPECS:
        name = str(spec["name"])
        cat_name = str(spec["category"])
        payload = {
            "category_id": cats[cat_name],
            "name": name,
            "description": spec["description"],
            "station": spec["station"],
            "price": spec["price"],
            "image_url": spec["image_url"],
            "badge": spec["badge"],
            "recipe_steps": spec["recipe_steps"],
            "modifiers": spec["modifiers"],
        }
        if name in existing_by_name:
            dish_id = str(existing_by_name[name]["id"])
            updated = admin.json(
                "PATCH",
                f"/api/v1/menu-items/{dish_id}",
                (200,),
                {
                    "category_id": cats[cat_name],
                    "description": spec["description"],
                    "image_url": spec["image_url"],
                    "badge": spec["badge"],
                    "recipe_steps": spec["recipe_steps"],
                    "modifiers": spec["modifiers"],
                },
            )
            dish_by_name[name] = updated if isinstance(updated, dict) else existing_by_name[name]
        else:
            created = admin.json("POST", "/api/v1/menu-items", (201,), payload)
            dish_by_name[name] = created if isinstance(created, dict) else {}

    _emit(
        True,
        "Seed 1 restaurant, 6 tables & 8 dishes (with images, badges, SOP & modifiers)",
        f"branch={br_id}",
    )
    return br_id, tables, dish_by_name, uids.get("admin@hotpot.vn", "")


def _seed_inventory_and_shelf_life(
    manager: ApiSession,
    admin: ApiSession,
    br_id: str,
    dish_by_name: dict[str, dict[str, object]],
) -> str:
    """Seed warehouses, 8 ingredients, 8 BOMs, 2 suppliers, 1 pending PO, and shelf-life."""
    # Create MAIN warehouse (default) - idempotent: reuse existing MAIN if present
    # API response uses storage_type + is_default, not warehouse_type
    main_wh = None
    for row in _as_list(manager.json("GET", f"/api/v1/warehouses?branch_id={br_id}", (200,))):
        if row.get("is_default") is True:
            main_wh = row
            break
    if main_wh is None:
        main_wh = _get_or_create(
            manager,
            f"/api/v1/warehouses?branch_id={br_id}",
            "name",
            "Kho Tổng",
            {
                "branch_id": br_id,
                "name": "Kho Tổng",
                "warehouse_type": "MAIN",
                "storage_type": "COLD",
                "is_default": True,
            },
        )
    main_wh_id = str(main_wh["id"])

    # Create ZONE warehouses (Kitchen & Bar, children of MAIN)
    kitchen_wh = _get_or_create(
        manager,
        f"/api/v1/warehouses?branch_id={br_id}",
        "name",
        "Kho Bếp",
        {
            "branch_id": br_id,
            "name": "Kho Bếp",
            "warehouse_type": "ZONE",
            "parent_warehouse_id": main_wh_id,
            "storage_type": "COLD",
            "is_default": False,
        },
    )
    _get_or_create(
        manager,
        f"/api/v1/warehouses?branch_id={br_id}",
        "name",
        "Kho Bar",
        {
            "branch_id": br_id,
            "name": "Kho Bar",
            "warehouse_type": "ZONE",
            "parent_warehouse_id": main_wh_id,
            "storage_type": "BEVERAGE",
            "is_default": False,
        },
    )
    kitchen_wh_id = str(kitchen_wh["id"])

    expiry = (datetime.now(UTC) + timedelta(days=30)).date().isoformat()
    ing_by_name: dict[str, dict[str, object]] = {}
    for name, category, unit, cost, min_th, init_qty, shelf_hours in ING_SPECS:
        ing = _get_or_create(
            manager,
            "/api/v1/ingredients",
            "name",
            name,
            {
                "branch_id": br_id,
                "name": name,
                "category": category,
                "unit": unit,
                "unit_cost": cost,
                "min_threshold": min_th,
                "initial_quantity": init_qty,
                "opened_shelf_life_hours": shelf_hours,
                "primary_expiry_date": expiry,
                "supplier_ref": "HD-DEMO-02" if category in ("Thịt", "Hải sản") else "HD-DEMO-01",
            },
        )
        ing_by_name[name] = ing

    # Transfer stock from MAIN to KITCHEN for all ingredients
    # Use supplier_ref as lot_no for traceability
    # Query actual stock in MAIN warehouse for each ingredient
    transfer_lines: list[dict[str, object]] = []
    for name, category, unit, cost, min_th, init_qty, shelf_hours in ING_SPECS:
        if Decimal(str(init_qty)) > 0:
            ing = ing_by_name[name]
            supplier_ref = "HD-DEMO-02" if category in ("Thịt", "Hải sản") else "HD-DEMO-01"
            # Check actual stock in MAIN warehouse for this ingredient
            stock_resp = manager.json(
                "GET",
                f"/api/v1/stock?branch_id={br_id}&warehouse_type=MAIN",
                (200,),
            )
            stock_list = _as_list(stock_resp)
            main_qty = Decimal("0")
            for s in stock_list:
                if str(s.get("ingredient_id")) == str(ing["id"]):
                    main_qty = Decimal(str(s.get("physical", "0")))
                    break
            if main_qty > 0:
                # Transfer the actual available quantity in MAIN
                transfer_qty = str(main_qty)
                transfer_lines.append(
                    {
                        "ingredient_id": str(ing["id"]),
                        "lot_no": supplier_ref,
                        "expiry_date": expiry,
                        "requested_qty": transfer_qty,
                        "unit": unit,
                    }
                )

    if transfer_lines:
        document_no = f"SEED-TRANSFER-{uuid4().hex[:8]}"
        transfer_resp = manager.json(
            "POST",
            "/api/v1/stock-transfers",
            (201,),
            {
                "document_no": document_no,
                "source_warehouse_id": main_wh_id,
                "dest_warehouse_id": kitchen_wh_id,
                "lines": transfer_lines,
                "notes": "Initial stock transfer MAIN -> KITCHEN for demo",
            },
        )
        transfer_id = str(transfer_resp.get("id", "")) if isinstance(transfer_resp, dict) else ""
        if transfer_id:
            manager.json(
                "POST",
                f"/api/v1/stock-transfers/{transfer_id}/complete",
                (200,),
                {},
            )
            _emit(
                True,
                "Stock transfer MAIN -> KITCHEN completed",
                f"doc={document_no}, lines={len(transfer_lines)}",
            )
    else:
        _emit(
            True,
            "Stock transfer MAIN -> KITCHEN skipped",
            "MAIN warehouse already empty (stock already in KITCHEN)",
        )

    bom_menus = {
        str(r.get("menu_item_id", ""))
        for r in _as_list(manager.json("GET", "/api/v1/recipes", (200,)))
    }
    for dish_name, ing_name, qty, unit in BOM_SPECS:
        dish_id = str(dish_by_name[dish_name]["id"])
        if dish_id not in bom_menus:
            ing_id = str(ing_by_name[ing_name]["id"])
            manager.json(
                "POST",
                "/api/v1/recipes",
                (201,),
                {"menu_item_id": dish_id, "items": [{"ingredient_id": ing_id, "quantity_per_unit": qty, "unit": unit}]},
            )

    sup_specs: tuple[tuple[str, str, str, str], ...] = (
        ("Nông Sản Sạch Việt", "0909888777", "Rau củ & Gia vị", "HD-DEMO-01"),
        ("Hải Sản Biển Đông", "0908777666", "Hải sản & Thịt", "HD-DEMO-02"),
    )
    sup_by_name: dict[str, dict[str, object]] = {}
    for sup_name, phone, category, contract_code in sup_specs:
        sup_by_name[sup_name] = _get_or_create(
            admin,
            "/api/v1/suppliers",
            "name",
            sup_name,
            {
                "name": sup_name,
                "phone": phone,
                "category": category,
                "contract_code": contract_code,
            },
        )

    pos = _as_list(manager.json("GET", f"/api/v1/purchase-orders?branch_id={br_id}", (200,)))
    if not any(str(po.get("status", "")).upper() == "PENDING" for po in pos):
        today = datetime.now(UTC).date()
        nam_id = str(ing_by_name["Nấm Kim Châm"]["id"])
        manager.json(
            "POST",
            "/api/v1/purchase-orders",
            (201,),
            {
                "branch_id": br_id,
                "supplier_id": str(sup_by_name["Nông Sản Sạch Việt"]["id"]),
                "order_date": today.isoformat(),
                "expected_date": (today + timedelta(days=2)).isoformat(),
                "order_note": "Nhập bổ sung Nấm Kim Châm dưới ngưỡng tồn",
                "lines": [
                    {
                        "ingredient_id": nam_id,
                        "unit": "KG",
                        "ordered_qty": "10.000",
                        "unit_cost": "45000",
                    }
                ],
            },
        )

    for ing_name, hours in (("Ba Chỉ Bò Mỹ", 24), ("Tôm Sú Tươi", 12), ("Cốt Lẩu Thái", 48)):
        admin.json(
            "PUT",
            "/api/v1/shelf-life/rules",
            (200,),
            {
                "ingredient_id": str(ing_by_name[ing_name]["id"]),
                "item_type": "RAW_OPENED",
                "shelf_life_hours": hours,
                "storage_condition": "CHILLED",
                "is_active": True,
            },
        )

    catalog = admin.json("GET", f"/api/v1/shelf-life/items?branch_id={br_id}", (200,))
    existing_templates = set()
    if isinstance(catalog, dict) and isinstance(catalog.get("prep_templates"), list):
        existing_templates = {
            str(t.get("name", "")) for t in catalog["prep_templates"] if isinstance(t, dict)
        }
    prep_specs: tuple[tuple[str, str, str, int], ...] = (
        ("Bò Mỹ Thái Lát", "Ba Chỉ Bò Mỹ", "KG", 8),
        ("Nước Lẩu Thái Pha Sẵn", "Cốt Lẩu Thái", "PAK", 12),
    )
    for tpl_name, src_name, unit, hours in prep_specs:
        if tpl_name not in existing_templates:
            admin.json(
                "PUT",
                "/api/v1/shelf-life/prep-templates",
                (200,),
                {
                    "name": tpl_name,
                    "source_ingredient_id": str(ing_by_name[src_name]["id"]),
                    "unit": unit,
                    "prep_shelf_life_hours": hours,
                    "is_active": True,
                },
            )

    first_ing_id = str(ing_by_name["Cốt Lẩu Thái"]["id"])
    _emit(True, "Seed Kho Bếp/Bar, 8 ingredients (KG/PAK), 8 BOMs, 2 suppliers, PO & shelf-life", first_ing_id)
    return first_ing_id


def _seed_promotions_and_reviews(
    marketing: ApiSession,
    public: ApiSession,
    manager: ApiSession,
    br_id: str,
) -> None:
    """Seed 3 voucher campaigns and up to 3 realistic customer reviews idempotently."""
    for camp in build_campaign_specs(br_id):
        _get_or_create(marketing, "/api/v1/campaigns", "code", str(camp["code"]), camp)

    existing_reviews = _as_list(
        manager.json("GET", f"/api/v1/reviews?branch_id={br_id}", (200,))
    )
    if len(existing_reviews) < len(REVIEW_SPECS):
        for rev in REVIEW_SPECS[len(existing_reviews) :]:
            public.json(
                "POST",
                "/api/v1/reviews",
                (201,),
                {
                    "branch_id": br_id,
                    "table_number": rev["table_number"],
                    "customer_name": rev["customer_name"],
                    "customer_phone": rev["customer_phone"],
                    "rating": rev["rating"],
                    "topic": rev["topic"],
                    "comment": rev["comment"],
                },
            )
    _emit(True, "Seed 3 campaigns & customer reviews (with contact info)", f"branch={br_id}")


def _pick_available_table(
    waiter: ApiSession,
    branch_id: str,
    fallback_table_id: str,
) -> tuple[str, str]:
    """Query live tables for branch_id and pick the first AVAILABLE table."""
    live_tables = _as_list(waiter.json("GET", f"/api/v1/tables?branch_id={branch_id}", (200,)))
    for tbl in live_tables:
        if str(tbl.get("status", "")).upper() == "AVAILABLE":
            return str(tbl["id"]), str(tbl.get("table_number", ""))
    return fallback_table_id, "B01"


def run_order_flow(
    base_url: str,
    password: str,
    branch_id: str,
    tables: list[dict[str, object]],
    dish_by_name: dict[str, dict[str, object]],
    waiter: ApiSession | None = None,
    kitchen: ApiSession | None = None,
    manager: ApiSession | None = None,
) -> bool:
    """Run full E2E order->voucher->cash+tip->workers->KDS->table close flow."""
    if waiter is None:
        waiter = ApiSession(base_url)
        waiter.login("waiter.q1@hotpot.vn", password)
    if kitchen is None:
        kitchen = ApiSession(base_url)
        kitchen.login("kitchen.q1@hotpot.vn", password)
    if manager is None:
        manager = ApiSession(base_url)
        manager.login("manager.q1@hotpot.vn", password)

    table_id, table_number = _pick_available_table(waiter, branch_id, str(tables[0]["id"]))

    # Close any existing session for this table to ensure clean state
    existing_sessions = _as_list(waiter.json("GET", f"/api/v1/table-sessions?branch_id={branch_id}&table_id={table_id}", (200,)))
    for sess in existing_sessions:
        if str(sess.get("status", "")).upper() in ("OPEN", "ORDERING", "SERVING"):
            # First try to close - if it fails with blocking orders, cancel them
            close_status, close_body = waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": str(sess["id"])})
            print(f"[DEBUG] Close session {sess['id']}: status={close_status}, body={close_body}")
            if close_status == 409:
                # Extract blocking order IDs from error response
                import json as _json
                try:
                    error_data = _json.loads(close_body) if isinstance(close_body, str) else close_body
                    blocking_orders = error_data.get("error", {}).get("details", {}).get("blocking_order_ids", [])
                    for order_id in blocking_orders:
                        print(f"[DEBUG] Cancel blocking order {order_id}")
                        waiter.request("POST", f"/api/v1/orders/{order_id}/cancel", {"reason": "Cleanup for new test"})
                    # Try close again after cancelling orders
                    close_status, close_body = waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": str(sess["id"])})
                    print(f"[DEBUG] Retry close session {sess['id']}: status={close_status}, body={close_body}")
                except Exception as e:
                    print(f"[DEBUG] Error parsing blocking orders: {e}")
            elif close_status not in (200, 201):
                # If close fails for other reasons, log and continue
                pass

    # Wait for session to actually close
    import time as _time
    for _ in range(10):
        existing_sessions = _as_list(waiter.json("GET", f"/api/v1/table-sessions?branch_id={branch_id}&table_id={table_id}", (200,)))
        open_sessions = [s for s in existing_sessions if str(s.get("status", "")).upper() in ("OPEN", "ORDERING", "SERVING")]
        if not open_sessions:
            break
        _time.sleep(0.5)
    else:
        # If still open after wait, try force close again
        existing_sessions = _as_list(waiter.json("GET", f"/api/v1/table-sessions?branch_id={branch_id}&table_id={table_id}", (200,)))
        for sess in existing_sessions:
            if str(sess.get("status", "")).upper() in ("OPEN", "ORDERING", "SERVING"):
                print(f"[DEBUG] Force close session {sess['id']}")
                waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": str(sess["id"])})
                _time.sleep(0.5)

    # Cancel any existing orders for this table that might have holds
    # List orders for this table (via sessions)
    existing_sessions = _as_list(waiter.json("GET", f"/api/v1/table-sessions?branch_id={branch_id}&table_id={table_id}", (200,)))
    for sess in existing_sessions:
        sess_id = str(sess.get("id", ""))
        if sess_id:
            # Get orders for this session
            orders_resp = waiter.json("GET", f"/api/v1/orders?session_id={sess_id}", (200,))
            orders = _as_list(orders_resp)
            for order in orders:
                order_id = str(order.get("id", ""))
                order_status = str(order.get("status", "")).upper()
                if order_id and order_status not in ("COMPLETED", "CANCELLED"):
                    print(f"[DEBUG] Cancel stale order {order_id} (status={order_status})")
                    cancel_status, _ = waiter.request("POST", f"/api/v1/orders/{order_id}/cancel", {"reason": "Cleanup for new test"})
                    if cancel_status == 409:
                        # Order has payment blocking cancel - check if it's PENDING_CASH, PAYMENT_PENDING, or RECONCILING
                        pay_status, pay_body = waiter.request("GET", f"/api/v1/payments/transactions?branch_id={branch_id}&order_id={order_id}")
                        print(f"[DEBUG] Get transactions for order {order_id}: status={pay_status}, body={pay_body}")
                        if pay_status == 200:
                            import json as _json
                            transactions = _json.loads(pay_body) if isinstance(pay_body, str) else (pay_body if isinstance(pay_body, list) else [])
                            for txn in transactions:
                                attempt_id = txn.get("id")
                                txn_status = txn.get("status")
                                print(f"[DEBUG] Transaction: attempt_id={attempt_id}, status={txn_status}")
                                if attempt_id and txn_status in ("PENDING_CASH", "PENDING", "PAYMENT_PENDING", "RECONCILING"):
                                    # Try to mark payment as FAILED via results endpoint (requires PAYMENT_MAN)
                                    result_status, result_body = waiter.request("POST", "/api/v1/payments/results", {
                                        "attempt_id": attempt_id,
                                        "status": "FAILED",
                                        "gateway_ref": f"cleanup:{attempt_id}",
                                        "amount_received": "0",
                                        "currency": "VND",
                                        "verified_by": "test_cleanup",
                                        "gateway_response": {}
                                    })
                                    print(f"[DEBUG] Mark payment FAILED for attempt {attempt_id}: status={result_status}, body={result_body}")
                            # Try cancel again after attempting to resolve payment
                            cancel_status2, _ = waiter.request("POST", f"/api/v1/orders/{order_id}/cancel", {"reason": "Cleanup for new test"})
                            print(f"[DEBUG] Retry cancel order {order_id}: status={cancel_status2}")

    # After cleaning up all orders, retry closing any still-open sessions
    existing_sessions = _as_list(waiter.json("GET", f"/api/v1/table-sessions?branch_id={branch_id}&table_id={table_id}", (200,)))
    for sess in existing_sessions:
        if str(sess.get("status", "")).upper() in ("OPEN", "ORDERING", "SERVING"):
            print(f"[DEBUG] Final retry close session {sess['id']}")
            close_status, close_body = waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": str(sess["id"])})
            print(f"[DEBUG] Final retry close session {sess['id']}: status={close_status}, body={close_body}")

    # Wait for holds to be released after order cancellation (async processing)
    import time as _time
    for _ in range(10):
        # Check if there are any RESERVED holds for this branch
        holds_resp = manager.json("GET", f"/api/v1/holds?branch_id={branch_id}&status=RESERVED", (200,))
        holds = _as_list(holds_resp)
        if not holds:
            break
        print(f"[DEBUG] Waiting for {len(holds)} RESERVED holds to be released...")
        _time.sleep(0.5)
    else:
        # Force expire holds if still pending
        print("[DEBUG] Force expiring holds...")
        manager.request("POST", "/api/v1/holds/expire", {})

    # Ensure KITCHEN warehouse has enough stock for the order
    # Transfer from MAIN to KITCHEN for ingredients needed by the 3 test dishes
    # Get MAIN and KITCHEN warehouse IDs (use manager for warehouse APIs)
    warehouses_resp = manager.json("GET", f"/api/v1/warehouses?branch_id={branch_id}", (200,))
    warehouses = _as_list(warehouses_resp)
    main_wh_id = ""
    kitchen_wh_id = ""
    for wh in warehouses:
        if wh.get("warehouse_type") == "MAIN":
            main_wh_id = str(wh.get("id", ""))
        elif wh.get("warehouse_type") == "ZONE" and (not kitchen_wh_id or wh.get("name") == "Kho Bếp"):
            kitchen_wh_id = str(wh.get("id", ""))

    if main_wh_id and kitchen_wh_id:
        # Check stock in KITCHEN for key ingredients
        # We need: Cốt Lẩu Thái (1 PAK), Ba Chỉ Bò Mỹ (0.25 KG), Đào Ngâm (0.1 PAK)
        # Get ingredient IDs
        ingredients_resp = manager.json("GET", "/api/v1/ingredients", (200,))
        ingredients = _as_list(ingredients_resp)
        ing_id_map = {ing.get("name"): str(ing.get("id", "")) for ing in ingredients}

        transfer_lines = []
        # Cốt Lẩu Thái - 1 PAK
        if "Cốt Lẩu Thái" in ing_id_map:
            stock_resp = manager.json("GET", f"/api/v1/stock?branch_id={branch_id}&warehouse_id={kitchen_wh_id}&ingredient_id={ing_id_map['Cốt Lẩu Thái']}", (200,))
            stock_list = _as_list(stock_resp)
            for s in stock_list:
                if str(s.get("warehouse_id")) == kitchen_wh_id:
                    available = Decimal(str(s.get("available", "0")))
                    if available < Decimal("1.0"):
                        transfer_lines.append({
                            "ingredient_id": ing_id_map["Cốt Lẩu Thái"],
                            "lot_no": "HD-DEMO-01",
                            "expiry_date": (datetime.now(UTC) + timedelta(days=30)).date().isoformat(),
                            "requested_qty": "1.0",
                            "unit": "PAK",
                        })
                    break

        # Ba Chỉ Bò Mỹ - 0.25 KG
        if "Ba Chỉ Bò Mỹ" in ing_id_map:
            stock_resp = manager.json("GET", f"/api/v1/stock?branch_id={branch_id}&warehouse_id={kitchen_wh_id}&ingredient_id={ing_id_map['Ba Chỉ Bò Mỹ']}", (200,))
            stock_list = _as_list(stock_resp)
            for s in stock_list:
                if str(s.get("warehouse_id")) == kitchen_wh_id:
                    available = Decimal(str(s.get("available", "0")))
                    if available < Decimal("0.25"):
                        transfer_lines.append({
                            "ingredient_id": ing_id_map["Ba Chỉ Bò Mỹ"],
                            "lot_no": "HD-DEMO-02",
                            "expiry_date": (datetime.now(UTC) + timedelta(days=30)).date().isoformat(),
                            "requested_qty": "0.25",
                            "unit": "KG",
                        })
                    break

        # Đào Ngâm - 0.1 PAK
        if "Đào Ngâm" in ing_id_map:
            stock_resp = manager.json("GET", f"/api/v1/stock?branch_id={branch_id}&warehouse_id={kitchen_wh_id}&ingredient_id={ing_id_map['Đào Ngâm']}", (200,))
            stock_list = _as_list(stock_resp)
            for s in stock_list:
                if str(s.get("warehouse_id")) == kitchen_wh_id:
                    available = Decimal(str(s.get("available", "0")))
                    if available < Decimal("0.1"):
                        transfer_lines.append({
                            "ingredient_id": ing_id_map["Đào Ngâm"],
                            "lot_no": "HD-DEMO-01",
                            "expiry_date": (datetime.now(UTC) + timedelta(days=30)).date().isoformat(),
                            "requested_qty": "0.1",
                            "unit": "PAK",
                        })
                    break

        if transfer_lines:
            document_no = f"TEST-TRANSFER-{uuid4().hex[:8]}"
            transfer_resp = manager.json(
                "POST",
                "/api/v1/stock-transfers",
                (201,),
                {
                    "document_no": document_no,
                    "source_warehouse_id": main_wh_id,
                    "dest_warehouse_id": kitchen_wh_id,
                    "lines": transfer_lines,
                    "notes": "Test stock transfer MAIN -> KITCHEN for order flow",
                },
            )
            transfer_id = str(transfer_resp.get("id", "")) if isinstance(transfer_resp, dict) else ""
            if transfer_id:
                manager.json(
                    "POST",
                    f"/api/v1/stock-transfers/{transfer_id}/complete",
                    (200,),
                    {},
                )
                print(f"[DEBUG] Test stock transfer completed: {document_no}, lines={len(transfer_lines)}")

    open_status, open_raw = waiter.request(
        "POST",
        "/api/v1/table-sessions/open",
        {"table_id": table_id, "branch_id": branch_id, "idempotent": False},
    )
    if open_status not in (200, 201):
        raise RuntimeError(f"POST /api/v1/table-sessions/open -> HTTP {open_status}: {open_raw}")
    sess = json.loads(open_raw) if open_raw else {}
    opened_fresh = open_status == 201
    session_id = str(sess.get("id", "")) if isinstance(sess, dict) else ""
    qr_token = str(sess.get("qr_token", "")) if isinstance(sess, dict) else ""
    if not session_id or not qr_token:
        return _emit(False, "Order flow: open session", "missing session_id or qr_token")
    _emit(True, "Order flow: open session", f"table={table_number}")

    order_id = ""
    for dish_name in ("Lẩu Thái Tom Yum", "Ba Chỉ Bò Mỹ", "Trà Đào Cam Sả"):
        payload: dict[str, object] = {
            "session_id": session_id,
            "branch_id": branch_id,
            "table_id": table_id,
            "menu_item_id": str(dish_by_name[dish_name]["id"]),
            "quantity": 1,
        }
        if order_id:
            payload["order_id"] = order_id
        item_resp = waiter.json("POST", "/api/v1/orders/items", (200, 201), payload)
        if isinstance(item_resp, dict):
            order_id = str(item_resp.get("order_id") or item_resp.get("id") or "")
    if not order_id:
        return _emit(False, "Order flow: add 3 items", "no order_id returned")
    _emit(True, "Order flow: add 3 items (3 stations)", f"order_id={order_id}")

    import uuid as _uuid
    quote_idem_key = f"quote-{order_id}-{_uuid.uuid4().hex[:8]}"
    quote_resp = waiter.json(
        "POST",
        "/api/v1/orders/quote",
        (200,),
        {"order_id": order_id, "voucher_code": "HOTPOT20"},
        headers={"Idempotency-Key": quote_idem_key},
    )
    if not isinstance(quote_resp, dict):
        return _emit(False, "Order flow: quote + HOTPOT20", "invalid quote response")
    _emit(
        True,
        "Order flow: quote + HOTPOT20",
        f"discount={quote_resp.get('discount_amount')} total={quote_resp.get('total_amount')}",
    )

    settle = waiter.json(
        "POST",
        "/api/v1/payments/session-settlement",
        (200, 201),
        {
            "session_id": session_id,
            "method": "CASH",
            "tip_amount": "20000",
            "close_session": False,
        },
    )
    attempt = settle.get("attempt") if isinstance(settle, dict) else None
    attempt_id = str(attempt.get("id", "")) if isinstance(attempt, dict) else ""
    payable_total = str(settle.get("payable_total", "0")) if isinstance(settle, dict) else "0"
    if not attempt_id:
        return _emit(False, "Order flow: session settlement", "no attempt_id")
    _emit(True, "Order flow: session settlement (tip 20k)", f"payable={payable_total}")

    cash_resp = waiter.json(
        "POST",
        "/api/v1/payments/cash",
        (200,),
        {"attempt_id": attempt_id, "cash_received": payable_total},
    )
    if not isinstance(cash_resp, dict) or cash_resp.get("status") != "SUCCEEDED":
        return _emit(False, "Order flow: cash confirm", f"resp={cash_resp}")
    _emit(True, "Order flow: cash confirm", f"receipt={cash_resp.get('receipt_no')}")

    confirmed = False
    for _ in range(25):
        ord_data = waiter.json("GET", f"/api/v1/orders/{order_id}", (200,))
        if (
            isinstance(ord_data, dict)
            and ord_data.get("status") == "CONFIRMED"
            and ord_data.get("payment_succeeded") is True
            and ord_data.get("stock_consumed") is True
        ):
            confirmed = True
            break
        time.sleep(1)
    if not _emit(confirmed, "Order flow: async worker saga -> CONFIRMED", order_id):
        return False

    kitchen.json("PATCH", f"/api/v1/orders/{order_id}/lines/0/ready", (200,), {"is_ready": True})
    served = kitchen.json("POST", f"/api/v1/orders/{order_id}/serve", (200,))
    completed = kitchen.json("POST", f"/api/v1/orders/{order_id}/complete", (200,))
    ok_kds = (
        isinstance(served, dict)
        and served.get("status") == "SERVED"
        and isinstance(completed, dict)
        and completed.get("status") == "COMPLETED"
    )
    if not _emit(ok_kds, "Order flow: KDS ready -> serve -> complete", order_id):
        return False

    close_status, close_raw = waiter.request(
        "POST", "/api/v1/table-sessions/close", {"session_id": session_id}
    )
    if opened_fresh:
        ok_close = close_status == 200
        if ok_close:
            closed = json.loads(close_raw) if close_raw else {}
            ok_close = isinstance(closed, dict) and closed.get("status") == "CLOSED"
    else:
        ok_close = close_status in (200, 409)
    return _emit(ok_close, "Order flow: close table session", f"session={session_id} ({close_status})")


def run_functional_tests(
    base_url: str,
    password: str,
    ids: dict[str, str],
) -> bool:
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
    s5, _ = admin.request("GET", f"/api/v1/orders/kitchen?branch_id={ids['branch']}")
    checks = [
        _emit(s1 == 403, "RBAC-01 waiter -> users", str(s1)),
        _emit(s2 == 403, "RBAC-02 manager -> price", str(s2)),
        _emit(s3 == 403, "RBAC-03 admin self-delete", str(s3)),
        _emit(s4 == 401, "SEC-01 SePay webhook fail-closed", str(s4)),
        _emit(s5 == 403, "RBAC-04 admin -> kitchen (SoD)", str(s5)),
    ]

    br_id = ids["branch"]
    func_table_id, _ = _pick_available_table(waiter, br_id, ids["table"])
    open_status, open_raw = waiter.request(
        "POST",
        "/api/v1/table-sessions/open",
        {"table_id": func_table_id, "branch_id": br_id, "idempotent": True},
    )
    if open_status not in (200, 201):
        raise RuntimeError(f"POST /api/v1/table-sessions/open -> HTTP {open_status}: {open_raw}")
    sess = json.loads(open_raw) if open_raw else {}
    opened_fresh = open_status == 201
    session_id = str(sess.get("id", "")) if isinstance(sess, dict) else ""
    qr = str(sess.get("qr_token", "")) if isinstance(sess, dict) else ""
    menu = _as_list(public.json("GET", f"/api/v1/menu-items?branch_id={br_id}", (200,)))
    camps = _as_list(public.json("GET", f"/api/v1/campaigns?branch_id={br_id}", (200,)))
    stock = _as_list(manager.json("GET", f"/api/v1/stock?branch_id={br_id}", (200,)))
    call = public.json(
        "POST", "/api/v1/service-calls", (201,), {"qr_token": qr, "request_type": "REFILL"}
    )
    call_id = str(call.get("id", "")) if isinstance(call, dict) else ""
    res_call = waiter.json("PATCH", f"/api/v1/service-calls/{call_id}/resolve", (200,))
    if session_id and opened_fresh:
        waiter.json("POST", "/api/v1/table-sessions/close", (200,), {"session_id": session_id})
    s_mat, _ = manager.request("GET", f"/api/v1/reports/revenue-cost-matrix?branch_id={br_id}")
    s_tip, _ = manager.request("GET", f"/api/v1/payments/tips?branch_id={br_id}")
    ok_call = isinstance(res_call, dict) and res_call.get("resolved") is True
    ok_rep = s_mat == 200 and s_tip == 200
    checks += [
        _emit(bool(qr), "UC-010 open & close session", f"qr_token={qr[:12]}..."),
        _emit(len(menu) >= 8, "UC-006 public menu", f"count={len(menu)}"),
        _emit(len(camps) >= 2, "UC-033 public vouchers", f"count={len(camps)}"),
        _emit(len(stock) >= 8, "UC-025 branch stock items", f"count={len(stock)}"),
        _emit(ok_call, "UC-043 service call", "resolved"),
        _emit(ok_rep, "UC-040 & BR-023 reports/tips", f"{s_mat}/{s_tip}"),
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

    admin, marketing, public = (
        ApiSession(args.base_url),
        ApiSession(args.base_url),
        ApiSession(args.base_url),
    )
    admin.login("admin@hotpot.vn", args.password)
    marketing.login("marketing@hotpot.vn", args.password)

    branch_id, tables, dish_by_name, admin_id = _seed_restaurant_and_menu(admin)
    manager = ApiSession(args.base_url)
    manager.login("manager.q1@hotpot.vn", args.password)

    ing_id = _seed_inventory_and_shelf_life(manager, admin, branch_id, dish_by_name)
    _seed_promotions_and_reviews(marketing, public, manager, branch_id)

    ids = {"branch": branch_id, "table": str(tables[0]["id"]), "ing": ing_id, "admin": admin_id}
    ok = True
    if not args.skip_order_flow:
        ok = run_order_flow(args.base_url, args.password, branch_id, tables, dish_by_name) and ok
    if not args.skip_tests:
        ok = run_functional_tests(args.base_url, args.password, ids) and ok
    sys.stdout.write(f"\nDemo login password: {args.password} | Branch ID: {branch_id}\n")
    sys.stdout.write("Demo test accounts:\n")
    for role_name, email in DEMO_LOGIN_ACCOUNTS:
        sys.stdout.write(f"  - {role_name:<15} {email:<24} / {args.password}\n")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
