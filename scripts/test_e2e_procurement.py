"""End-to-end tests for suppliers and purchase orders (TC-046)."""

from __future__ import annotations

import time
import uuid

import pytest

from e2e_support import E2ETestContext


class TestSupplierPO:
    """Tests for supplier management and purchase order lifecycle."""

    @pytest.mark.e2e
    def test_supplier_crud(self, e2e_context: E2ETestContext) -> None:
        """TC-046: Nhà cung cấp và vòng đời PO - Create supplier, PO, receive/cancel."""
        import uuid
        unique_code = f"CONTRACT-E2E-{uuid.uuid4().hex[:8]}"
        # Manager creates supplier
        supplier = e2e_context.manager.json(
            "POST",
            "/api/v1/suppliers",
            (201,),
            {"name": "Test Supplier E2E", "phone": "0900000000", "contract_code": unique_code},
        )
        supplier_id = supplier.get("id", "")
        assert supplier_id

        # Manager creates PO - schema uses lines with ingredient_id, unit, ordered_qty, unit_cost
        # Use the ingredient's actual unit (PAK for Cốt Lẩu Thái)
        po = e2e_context.manager.json(
            "POST",
            "/api/v1/purchase-orders",
            (201,),
            {
                "branch_id": e2e_context.branch_id,
                "supplier_id": supplier_id,
                "lines": [{"ingredient_id": e2e_context.ing_id, "unit": "PAK", "ordered_qty": "10.000", "unit_cost": "50000"}],
            },
        )
        po_id = po.get("id", "")
        assert po_id

        # Receive PO - schema requires document_no, lines with ingredient_id, received_qty, lot_no, expiry_date
        from datetime import date, timedelta
        expiry = (date.today() + timedelta(days=30)).isoformat()
        status, body = e2e_context.manager.request(
            "POST",
            f"/api/v1/purchase-orders/{po_id}/receive",
            {"document_no": f"REC-E2E-{uuid.uuid4().hex[:8]}", "lines": [{"ingredient_id": e2e_context.ing_id, "received_qty": "10.000", "lot_no": f"LOT-E2E-{uuid.uuid4().hex[:8]}", "expiry_date": expiry}]},
        )
        assert status in (200, 201), f"Receive PO failed: {status} - {body}"

        # Cleanup
        if supplier_id:
            e2e_context.manager.request("DELETE", f"/api/v1/suppliers/{supplier_id}")
