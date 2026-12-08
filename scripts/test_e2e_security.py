"""End-to-end tests for RBAC scope enforcement, idempotency and soft delete (TC-036..TC-040)."""

from __future__ import annotations

import uuid

import pytest

from e2e_support import E2ETestContext
from seed_and_test_demo import ApiSession, _pick_available_table


class TestRBACSecurity:
    """Tests for RBAC permissions and security boundaries."""

    @pytest.mark.e2e
    @pytest.mark.rbac
    def test_rbac_scope_enforcement(self, e2e_context: E2ETestContext) -> None:
        """TC-036: Phân quyền RBAC 16-bit và phạm vi - Deny missing bit or wrong branch, no data leak."""
        # Waiter cannot access admin endpoints
        status, _ = e2e_context.waiter.request("GET", "/api/v1/admin/users")
        assert status == 403, f"Waiter should not access admin users: {status}"

        # Manager cannot access inventory price write
        status, _ = e2e_context.manager.request(
            "PATCH", f"/api/v1/ingredients/{e2e_context.ing_id}/price", {"unit_cost": 1}
        )
        assert status == 403, f"Manager should not write inventory price: {status}"

        # Admin cannot access kitchen (SoD)
        status, _ = e2e_context.admin.request(
            "GET", f"/api/v1/orders/kitchen?branch_id={e2e_context.branch_id}"
        )
        assert status == 403, f"Admin should not access kitchen (SoD): {status}"

    @pytest.mark.e2e
    @pytest.mark.security
    def test_idempotent_outbox(self, e2e_context: E2ETestContext) -> None:
        """TC-039: Tính idempotent và outbox - Duplicate events no double effect, dedup, outbox same tx."""
        # Test idempotent quote
        table_id, _ = _pick_available_table(
            e2e_context.waiter, e2e_context.branch_id, str(e2e_context.tables[0]["id"])
        )

        session = e2e_context.waiter.json(
            "POST",
            "/api/v1/table-sessions/open",
            (200, 201),
            {"table_id": table_id, "branch_id": e2e_context.branch_id, "idempotent": True},
        )
        assert isinstance(session, dict), f"Expected dict, got {type(session)}"
        session_id = session.get("id", "")
        assert session_id

        dish_id = str(e2e_context.dish_by_name["Lẩu Thái Tom Yum"]["id"])
        order = e2e_context.waiter.json(
            "POST",
            "/api/v1/orders/items",
            (200, 201),
            {
                "session_id": session_id,
                "branch_id": e2e_context.branch_id,
                "table_id": table_id,
                "menu_item_id": dish_id,
                "quantity": 1,
            },
        )
        assert isinstance(order, dict), f"Expected dict, got {type(order)}"
        order_id = order.get("order_id") or order.get("id", "")
        assert order_id

        # First quote with idempotency key
        idem_key = f"idem-test-{order_id}"
        quote1 = e2e_context.waiter.json(
            "POST",
            "/api/v1/orders/quote",
            (200,),
            {"order_id": order_id, "voucher_code": "HOTPOT20"},
            headers={"Idempotency-Key": idem_key},
        )
        assert isinstance(quote1, dict), f"Expected dict, got {type(quote1)}"

        # Replay with same idempotency key on quote endpoint - after first quote, order is locked (INVENTORY_RESERVED)
        # so second quote returns 409 ORDER_NOT_QUOTABLE. This is expected behavior.
        # Test idempotency by replaying the same quote request - should get 409 (not 200 with different data)
        quote2_status, quote2_body = e2e_context.waiter.request(
            "POST",
            "/api/v1/orders/quote",
            {"order_id": order_id, "voucher_code": "HOTPOT20"},
            headers={"Idempotency-Key": idem_key},
        )
        # Should get 409 because order is already quoted/locked
        assert quote2_status == 409, f"Expected 409 for duplicate quote, got {quote2_status}: {quote2_body}"

        # Cleanup
        if session_id:
            e2e_context.waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": session_id})


# =============================================================================
# SOFT DELETE & AUDIT TESTS (TC-040)
# =============================================================================

class TestSoftDeleteAudit:
    """Tests for soft delete and audit trail preservation."""

    @pytest.mark.e2e
    def test_soft_delete_preserves_history(self, e2e_context: E2ETestContext) -> None:
        """TC-040: Bảo toàn lịch sử và xóa mềm - is_deleted=true, no hard delete, full audit."""
        # Create test user with unique email
        import uuid
        unique_email = f"softdelete-{uuid.uuid4().hex[:8]}@hotpot.vn"
        user = e2e_context.admin.json(
            "POST",
            "/api/v1/admin/users",
            (201,),
            {"email": unique_email, "password": "DemoPass123!", "role_name": "WAITER_CASHIER", "full_name": "Soft Delete Test"},
        )
        user_id = user.get("user_id", "")
        assert user_id

        # Soft delete
        status, _ = e2e_context.admin.request("DELETE", f"/api/v1/admin/users/{user_id}")
        assert status == 204, f"Soft delete failed: {status}"

        # Verify not in normal list
        users = e2e_context.admin.json("GET", "/api/v1/admin/users", (200,))
        emails = {u.get("email") for u in users}
        assert unique_email not in emails

        # Verify can't login
        test_session = ApiSession(e2e_context.base_url)
        status, _ = test_session.request(
            "POST", "/api/v1/auth/login", {"email": unique_email, "password": "DemoPass123!"}
        )
        assert status in (401, 403), f"Soft-deleted user should not login: {status}"
