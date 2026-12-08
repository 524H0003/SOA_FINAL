"""End-to-end tests for shelf-life labels and disposal approval (TC-049)."""

from __future__ import annotations

import pytest

from e2e_support import E2ETestContext


class TestShelfLifeDisposal:
    """Tests for shelf life labels and disposal approval."""

    @pytest.mark.e2e
    def test_shelf_life_label_and_disposal(self, e2e_context: E2ETestContext) -> None:
        """TC-049: Báo hủy và duyệt hủy lô hết hạn - Kitchen reports, Manager approves, Admin cancels error."""
        # First, get the rule_id for the ingredient (Cốt Lẩu Thái has RAW_OPENED rule with 48h)
        catalog = e2e_context.kitchen.json(
            "GET", f"/api/v1/shelf-life/items?branch_id={e2e_context.branch_id}", (200,)
        )
        rules = catalog.get("rules", [])
        rule_id = None
        for rule in rules:
            if rule.get("ingredient_id") == e2e_context.ing_id and rule.get("item_type") == "RAW_OPENED":
                rule_id = rule.get("id")
                break
        
        # If no rule found, use PREP_BATCH with a prep template
        if not rule_id:
            prep_templates = catalog.get("prep_templates", [])
            if prep_templates:
                # Use first prep template
                prep_template_id = prep_templates[0].get("id")
                status, body = e2e_context.kitchen.request(
                    "POST",
                    "/api/v1/shelf-life/labels",
                    {
                        "branch_id": e2e_context.branch_id,
                        "label_type": "PREP_BATCH",
                        "prep_template_id": prep_template_id,
                        "batch_qty_label": "1.000",
                        "deduct_stock_qty": "1.000",
                    },
                )
            else:
                # Skip test if no rule or template available
                pytest.skip("No shelf-life rule or prep template available for label creation")
        else:
            # Kitchen opens package and creates label - schema requires branch_id, label_type, rule_id, batch_qty_label, deduct_stock_qty
            label = e2e_context.kitchen.json(
                "POST",
                "/api/v1/shelf-life/labels",
                (200, 201),
                {
                    "branch_id": e2e_context.branch_id,
                    "label_type": "RAW_OPENED",
                    "rule_id": rule_id,
                    "batch_qty_label": "1.000",
                    "deduct_stock_qty": "1.000",
                },
            )
        label_id = label.get("id", "")
        assert label_id

        # Kitchen reports for disposal
        status, body = e2e_context.kitchen.request(
            "POST", f"/api/v1/shelf-life/labels/{label_id}/report-disposal", {"disposal_note": "Expired"}
        )
        assert status == 200, f"Report disposal failed: {status} - {body}"

        # Manager approves disposal
        status, body = e2e_context.manager.request(
            "POST", f"/api/v1/shelf-life/labels/{label_id}/approve-disposal", {}
        )
        assert status == 200, f"Approve disposal failed: {status} - {body}"

        # Admin tries to cancel already disposed label - should fail with 409
        status, body = e2e_context.admin.request("DELETE", f"/api/v1/shelf-life/labels/{label_id}")
        assert status == 409, f"Admin cancel disposed label should fail: {status} - {body}"
