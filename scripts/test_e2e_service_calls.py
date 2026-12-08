"""End-to-end tests for waiter/customer service calls (TC-047)."""

from __future__ import annotations

import pytest

from e2e_support import E2ETestContext
from seed_and_test_demo import _as_list, _pick_available_table


class TestServiceCalls:
    """Tests for table service calls from customers."""

    @pytest.mark.e2e
    def test_service_call_flow(self, e2e_context: E2ETestContext) -> None:
        """TC-047: Yêu cầu phục vụ tại bàn - Customer POST from QR session, waiter resolves."""
        # First, try to close any existing sessions on tables to free them up
        tables = _as_list(e2e_context.waiter.json("GET", f"/api/v1/tables?branch_id={e2e_context.branch_id}", (200,)))
        for tbl in tables:
            session_id = tbl.get("active_session_id")
            if session_id:
                e2e_context.waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": session_id})
        
        table_id, _ = _pick_available_table(
            e2e_context.waiter, e2e_context.branch_id, str(e2e_context.tables[0]["id"])
        )

        session = e2e_context.waiter.json(
            "POST",
            "/api/v1/table-sessions/open",
            (200, 201),
            {"table_id": table_id, "branch_id": e2e_context.branch_id, "idempotent": True},
        )
        qr_token = session.get("qr_token", "")
        session_id = session.get("id", "")
        assert qr_token and session_id, f"Missing qr_token or session_id: {session}"

        # Customer creates service call
        call = e2e_context.public.json(
            "POST",
            "/api/v1/service-calls",
            (201,),
            {"qr_token": qr_token, "request_type": "REFILL"},
        )
        call_id = call.get("id", "")
        assert call_id

        # Waiter resolves - PATCH with empty body
        resolved = e2e_context.waiter.json(
            "PATCH", f"/api/v1/service-calls/{call_id}/resolve", (200,), None
        )
        assert resolved.get("resolved") is True

        # Cleanup
        if session_id:
            e2e_context.waiter.request("POST", "/api/v1/table-sessions/close", {"session_id": session_id})
