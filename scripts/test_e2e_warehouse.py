"""End-to-end tests for warehouse hierarchy and MAIN to KITCHEN transfer (TC-050..TC-051)."""

from __future__ import annotations

import uuid
from decimal import Decimal

import pytest

from e2e_support import E2ETestContext
from seed_and_test_demo import _as_list


class TestWarehouse:
    """Tests for warehouse hierarchy and stock transfers."""

    def test_warehouse_hierarchy_main_kitchen(self, e2e_context: E2ETestContext) -> None:
        """TC-050: Qu\u1ea3n l\u00fd ph\u00e2n c\u1ea5p kho MAIN/KITCHEN - 1 MAIN (is_default) + nhi\u1ec1u KITCHEN (parent=MAIN) m\u1ed7i chi nh\u00e1nh."""
        # Get existing MAIN warehouse
        warehouses = e2e_context.manager.json(
            "GET", f"/api/v1/warehouses?branch_id={e2e_context.branch_id}", (200,)
        )
        main_wh = next((w for w in warehouses if w.get("warehouse_type") == "MAIN"), None)
        assert main_wh is not None, "MAIN warehouse not found"
        assert main_wh.get("is_default") is True, "MAIN warehouse should be default"
        main_wh_id = main_wh["id"]

        # Manager can create KITCHEN warehouse (child of MAIN)
        body = e2e_context.manager.json(
            "POST",
            "/api/v1/warehouses",
            (201,),
            {
                "name": "Test Kitchen E2E TC-050",
                "branch_id": e2e_context.branch_id,
                "warehouse_type": "KITCHEN",
                "parent_warehouse_id": main_wh_id,
                "is_default": False,
            },
        )
        assert isinstance(body, dict), f"Expected dict, got {type(body)}"
        kitchen_wh_id = body.get("id", "")
        assert kitchen_wh_id
        assert body.get("warehouse_type") == "KITCHEN"
        assert body.get("parent_warehouse_id") == main_wh_id
        assert body.get("is_default") is False

        # Verify KITCHEN appears in list
        warehouses2 = e2e_context.manager.json(
            "GET", f"/api/v1/warehouses?branch_id={e2e_context.branch_id}", (200,)
        )
        kitchen_wh = next((w for w in warehouses2 if w.get("id") == kitchen_wh_id), None)
        assert kitchen_wh is not None, "Created KITCHEN warehouse not found in list"
        assert kitchen_wh.get("warehouse_type") == "KITCHEN"
        assert kitchen_wh.get("parent_warehouse_id") == main_wh_id

        # Test: Cannot create second MAIN warehouse (should 409)
        status, body = e2e_context.manager.request(
            "POST",
            "/api/v1/warehouses",
            {
                "name": "Second MAIN",
                "branch_id": e2e_context.branch_id,
                "warehouse_type": "MAIN",
                "is_default": True,
            },
        )
        assert status == 409, f"Second MAIN should be 409, got {status}: {body}"

        # Test: Cannot create KITCHEN without parent MAIN (should 400/422)
        status, body = e2e_context.manager.request(
            "POST",
            "/api/v1/warehouses",
            {
                "name": "Orphan Kitchen",
                "branch_id": e2e_context.branch_id,
                "warehouse_type": "KITCHEN",
                "is_default": False,
            },
        )
        assert status in (400, 422), f"KITCHEN without parent should be 400/422, got {status}: {body}"

        # Test: Cannot set KITCHEN as is_default (should 400/422)
        status, body = e2e_context.manager.request(
            "POST",
            "/api/v1/warehouses",
            {
                "name": "Default Kitchen",
                "branch_id": e2e_context.branch_id,
                "warehouse_type": "KITCHEN",
                "parent_warehouse_id": main_wh_id,
                "is_default": True,
            },
        )
        assert status in (400, 422), f"KITCHEN as default should be 400/422, got {status}: {body}"

        # Test: MAIN cannot have parent (MAIN uniqueness guard fires first -> 409)
        status, body = e2e_context.manager.request(
            "POST",
            "/api/v1/warehouses",
            {
                "name": "MAIN with parent",
                "branch_id": e2e_context.branch_id,
                "warehouse_type": "MAIN",
                "parent_warehouse_id": kitchen_wh_id,
                "is_default": False,
            },
        )
        assert status in (400, 409, 422), (
            f"MAIN with parent should be rejected (400/409/422), got {status}: {body}"
        )

        # Cleanup
        if kitchen_wh_id:
            e2e_context.manager.request("DELETE", f"/api/v1/warehouses/{kitchen_wh_id}")

    @pytest.mark.e2e
    def test_stock_transfer_main_to_kitchen(self, e2e_context: E2ETestContext) -> None:
        """TC-051: Chuy\u1ec3n kho MAIN\u2192KITCHEN - Manager creates DRAFT, complete transfers stock, 2 StockLedger entries."""
        # Get MAIN and KITCHEN warehouses
        warehouses = e2e_context.manager.json(
            "GET", f"/api/v1/warehouses?branch_id={e2e_context.branch_id}", (200,)
        )
        main_wh = next((w for w in warehouses if w.get("warehouse_type") == "MAIN"), None)
        kitchen_wh = next((w for w in warehouses if w.get("warehouse_type") == "KITCHEN"), None)
        assert main_wh is not None, "MAIN warehouse not found"
        assert kitchen_wh is not None, "KITCHEN warehouse not found"
        main_wh_id = main_wh["id"]
        kitchen_wh_id = kitchen_wh["id"]

        # Get an ingredient that has no stock in MAIN warehouse
        ingredients = e2e_context.manager.json(
            "GET", f"/api/v1/ingredients?branch_id={e2e_context.branch_id}", (200,)
        )
        assert len(ingredients) > 0, "No ingredients found"
        
        # Find an ingredient with 0 stock in MAIN
        ing_id = None
        for ing in ingredients:
            stock_resp = e2e_context.manager.json(
                "GET",
                f"/api/v1/stock?branch_id={e2e_context.branch_id}&warehouse_id={main_wh_id}&ingredient_id={ing['id']}",
                (200,),
            )
            items = _as_list(stock_resp)
            qty = Decimal(str(items[0].get("quantity_on_hand", "0"))) if items else Decimal("0")
            print(f"DEBUG: Checking ingredient {ing['id']} ({ing['name']}) - MAIN stock: {qty}")
            if items and qty == Decimal("0"):
                ing_id = ing["id"]
                print(f"DEBUG: Found ingredient with 0 stock: {ing_id}")
                break

        # If all ingredients have stock, create a new test ingredient
        if ing_id is None:
            import uuid
            new_ing = e2e_context.manager.json(
                "POST",
                "/api/v1/ingredients",
                (201,),
                {
                    "name": f"Test Ingredient Transfer {uuid.uuid4().hex[:8]}",
                    "category": "Test",
                    "unit": "KG",
                    "min_threshold": "5.000",
                },
            )
            ing_id = new_ing["id"]
            print(f"DEBUG: Created new ingredient: {ing_id}")
        
        # Get initial stock in MAIN and KITCHEN
        main_stock_before = e2e_context.manager.json(
            "GET",
            f"/api/v1/stock?branch_id={e2e_context.branch_id}&warehouse_id={main_wh_id}&ingredient_id={ing_id}",
            (200,),
        )
        kitchen_stock_before = e2e_context.manager.json(
            "GET",
            f"/api/v1/stock?branch_id={e2e_context.branch_id}&warehouse_id={kitchen_wh_id}&ingredient_id={ing_id}",
            (200,),
        )
        main_qty_before = Decimal("0")
        kitchen_qty_before = Decimal("0")
        for s in _as_list(main_stock_before):
            if str(s.get("warehouse_id")) == main_wh_id:
                main_qty_before = Decimal(str(s.get("physical", "0")))
                break
        for s in _as_list(kitchen_stock_before):
            if str(s.get("warehouse_id")) == kitchen_wh_id:
                kitchen_qty_before = Decimal(str(s.get("physical", "0")))
                break

        # First, receive some stock into MAIN warehouse
        import uuid
        receipt_doc_no = f"TEST-RECEIPT-{uuid.uuid4().hex[:8]}"
        print(f"DEBUG: Using ingredient_id={ing_id} for receipt")
        status, body = e2e_context.manager.request(
            "POST",
            "/api/v1/receipts",
            {
                "branch_id": e2e_context.branch_id,
                "document_no": receipt_doc_no,
                "supplier_ref": "TEST-SUPPLIER-001",
                "lines": [
                    {
                        "ingredient_id": ing_id,
                        "lot_no": "TEST-LOT-RECEIPT-001",
                        "expiry_date": "2026-12-31",
                        "received_qty": "10.000",
                        "unit": "KG",
                    }
                ],
            },
        )
        print(f"DEBUG: Receipt status={status}, body={body}")
        assert status in (200, 201), f"Receive stock failed: {status} - {body}"
        
        # Check stock after receipt
        main_stock_after_receipt = e2e_context.manager.json(
            "GET",
            f"/api/v1/stock?branch_id={e2e_context.branch_id}&warehouse_id={main_wh_id}&ingredient_id={ing_id}",
            (200,),
        )
        print(f"DEBUG: MAIN stock after receipt: {main_stock_after_receipt}")
        
        # Update main_qty_before to reflect actual stock after receipt
        for s in _as_list(main_stock_after_receipt):
            if str(s.get("warehouse_id")) == main_wh_id:
                main_qty_before = Decimal(str(s.get("physical", "0")))
                break

        # Create stock transfer DRAFT
        import uuid
        document_no = f"TEST-TRANSFER-{uuid.uuid4().hex[:8]}"
        transfer_resp = e2e_context.manager.json(
            "POST",
            "/api/v1/stock-transfers",
            (201,),
            {
                "document_no": document_no,
                "source_warehouse_id": main_wh_id,
                "dest_warehouse_id": kitchen_wh_id,
                "lines": [
                    {
                        "ingredient_id": ing_id,
                        "lot_no": "TEST-LOT-001",
                        "expiry_date": "2026-12-31",
                        "requested_qty": "5.000",
                        "unit": "KG",
                    }
                ],
                "notes": "Test transfer MAIN -> KITCHEN",
            },
        )
        assert isinstance(transfer_resp, dict), f"Expected dict, got {type(transfer_resp)}"
        transfer_id = transfer_resp.get("id", "")
        assert transfer_id
        assert transfer_resp.get("status") == "DRAFT"

        # Complete the transfer
        complete_resp = e2e_context.manager.json(
            "POST",
            f"/api/v1/stock-transfers/{transfer_id}/complete",
            (200,),
            {},
        )
        assert isinstance(complete_resp, dict), f"Expected dict, got {type(complete_resp)}"
        assert complete_resp.get("status") == "RECEIVED"

        # Verify stock moved: check MAIN stock decreased by 5, KITCHEN stock increased by 5
        main_stock_after = e2e_context.manager.json(
            "GET",
            f"/api/v1/stock?branch_id={e2e_context.branch_id}&warehouse_id={main_wh_id}&ingredient_id={ing_id}",
            (200,),
        )
        kitchen_stock_after = e2e_context.manager.json(
            "GET",
            f"/api/v1/stock?branch_id={e2e_context.branch_id}&warehouse_id={kitchen_wh_id}&ingredient_id={ing_id}",
            (200,),
        )
        main_qty_after = Decimal("0")
        kitchen_qty_after = Decimal("0")
        for s in _as_list(main_stock_after):
            if str(s.get("warehouse_id")) == main_wh_id:
                main_qty_after = Decimal(str(s.get("physical", "0")))
                break
        for s in _as_list(kitchen_stock_after):
            if str(s.get("warehouse_id")) == kitchen_wh_id:
                kitchen_qty_after = Decimal(str(s.get("physical", "0")))
                break

        # MAIN should have decreased by 5 (transfer amount), KITCHEN should have increased by 5
        # main_qty_before was updated to reflect stock after receipt
        expected_main = main_qty_before - Decimal("5.000")
        expected_kitchen = kitchen_qty_before + Decimal("5.000")
        assert main_qty_after == expected_main, \
            f"MAIN stock should be {expected_main}, got {main_qty_after}"
        assert kitchen_qty_after == expected_kitchen, \
            f"KITCHEN stock should be {expected_kitchen}, got {kitchen_qty_after}"

        # Test: Transfer with insufficient source stock should fail (400 or 409)
        transfer_resp2 = e2e_context.manager.json(
            "POST",
            "/api/v1/stock-transfers",
            (201,),
            {
                "document_no": f"TEST-TRANSFER-{uuid.uuid4().hex[:8]}",
                "source_warehouse_id": main_wh_id,
                "dest_warehouse_id": kitchen_wh_id,
                "lines": [
                    {
                        "ingredient_id": ing_id,
                        "lot_no": "TEST-LOT-002",
                        "expiry_date": "2026-12-31",
                        "requested_qty": "100.000",  # More than available
                        "unit": "KG",
                    }
                ],
                "notes": "Test transfer with insufficient stock",
            },
        )
        transfer_id2 = transfer_resp2.get("id", "")
        complete_resp2 = e2e_context.manager.request(
            "POST",
            f"/api/v1/stock-transfers/{transfer_id2}/complete",
            {},
        )
        assert complete_resp2[0] in (400, 409), f"Insufficient stock transfer should be 400/409, got {complete_resp2[0]}: {complete_resp2[1]}"

        # Test: Transfer from KITCHEN to MAIN should fail at creation (400 or 500)
        status, body = e2e_context.manager.request(
            "POST",
            "/api/v1/stock-transfers",
            {
                "document_no": f"TEST-TRANSFER-{uuid.uuid4().hex[:8]}",
                "source_warehouse_id": kitchen_wh_id,
                "dest_warehouse_id": main_wh_id,
                "lines": [
                    {
                        "ingredient_id": ing_id,
                        "lot_no": "TEST-LOT-003",
                        "expiry_date": "2026-12-31",
                        "requested_qty": "1.000",
                        "unit": "KG",
                    }
                ],
                "notes": "Test transfer KITCHEN -> MAIN (invalid)",
            },
        )
        assert status in (400, 500), f"KITCHEN->MAIN creation should be 400/500, got {status}: {body}"
