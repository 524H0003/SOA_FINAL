"""TraceabilityService for end-to-end ingredient traceability (UC-043)."""

from sqlalchemy.orm import Session

from app.models.stock import Stock
from app.models.stock_receipt import StockReceipt
from app.models.stock_receipt_line import StockReceiptLine
from app.models.stock_transfer import StockTransfer
from app.models.stock_transfer_line import StockTransferLine
from app.models.supplier import Supplier
from app.models.warehouse import Warehouse
from app.schemas.traceability.stock_by_lot_item_dict import StockByLotItemDict
from app.schemas.traceability.traceability_lot_item_dict import TraceabilityLotItemDict
from app.schemas.traceability.traceability_lot_response_dict import (
    TraceabilityLotResponseDict,
)
from app.schemas.traceability.traceability_order_response_dict import (
    TraceabilityOrderResponseDict,
)
from app.services.traceability.traceability_lookup_helper import (
    TraceabilityLookupHelper,
)
from app.services.traceability.traceability_order_tracer import TraceabilityOrderTracer


class TraceabilityService:
    """Service for tracing ingredient movements across the supply chain."""

    def __init__(self, db: Session) -> None:
        """Initialize TraceabilityService with DB session."""
        self.db = db
        self.lookup_helper = TraceabilityLookupHelper(db)
        self.order_tracer = TraceabilityOrderTracer(db)

    def trace_by_order(self, order_id: str) -> TraceabilityOrderResponseDict:
        """Trace ingredient flow for a specific order."""
        return self.order_tracer.trace_by_order(order_id)

    def trace_by_lot(self, lot_no: str) -> TraceabilityLotResponseDict:
        """Trace ingredient flow for a specific lot number.

        Returns chain: StockReceiptLine (lot) -> StockReceipt -> Supplier
        And forward: StockTransferLine (lot) -> StockTransfer
        """
        # Find receipt lines with this lot
        receipt_lines = (
            self.db.query(StockReceiptLine)
            .filter(
                StockReceiptLine.lot_no == lot_no,
                StockReceiptLine.is_deleted.is_(False),
            )
            .all()
        )

        # Find transfer lines with this lot
        transfer_lines = (
            self.db.query(StockTransferLine)
            .filter(
                StockTransferLine.lot_no == lot_no,
                StockTransferLine.is_deleted.is_(False),
            )
            .all()
        )

        trace_chain: list[TraceabilityLotItemDict] = []

        # Process receipt lines (inbound)
        for receipt_line in receipt_lines:
            receipt = (
                self.db.query(StockReceipt)
                .filter(StockReceipt.id == receipt_line.receipt_id)
                .first()
            )
            supplier = None
            if receipt and receipt.supplier_ref:
                supplier = (
                    self.db.query(Supplier)
                    .filter(
                        Supplier.contract_code == receipt.supplier_ref,
                        Supplier.is_deleted.is_(False),
                    )
                    .first()
                )

            trace_chain.append(
                {
                    "lot_no": lot_no,
                    "trace_type": "INBOUND_RECEIPT",
                    "ingredient_id": receipt_line.ingredient_id,
                    "ingredient_name": self.lookup_helper.get_ingredient_name(
                        receipt_line.ingredient_id
                    ),
                    "received_qty": float(receipt_line.received_qty),
                    "unit": receipt_line.unit,
                    "expiry_date": receipt_line.expiry_date.isoformat()
                    if receipt_line.expiry_date
                    else None,
                    "receipt_id": receipt.id if receipt else None,
                    "receipt_document_no": receipt.document_no if receipt else None,
                    "receipt_received_at": receipt.received_at.isoformat()
                    if receipt and receipt.received_at
                    else None,
                    "supplier_code": supplier.contract_code
                    if supplier
                    else receipt.supplier_ref
                    if receipt
                    else None,
                    "supplier_name": supplier.name if supplier else None,
                }
            )

        # Process transfer lines (internal movement)
        for transfer_line in transfer_lines:
            transfer = (
                self.db.query(StockTransfer)
                .filter(StockTransfer.id == transfer_line.transfer_id)
                .first()
            )
            source_wh = (
                self.db.query(Warehouse)
                .filter(Warehouse.id == transfer.source_warehouse_id)
                .first()
                if transfer
                else None
            )
            dest_wh = (
                self.db.query(Warehouse).filter(Warehouse.id == transfer.dest_warehouse_id).first()
                if transfer
                else None
            )

            trace_chain.append(
                {
                    "lot_no": lot_no,
                    "trace_type": "STOCK_TRANSFER",
                    "ingredient_id": transfer_line.ingredient_id,
                    "ingredient_name": self.lookup_helper.get_ingredient_name(
                        transfer_line.ingredient_id
                    ),
                    "requested_qty": float(transfer_line.requested_qty),
                    "shipped_qty": float(transfer_line.shipped_qty),
                    "received_qty": float(transfer_line.received_qty),
                    "unit": transfer_line.unit,
                    "expiry_date": transfer_line.expiry_date.isoformat()
                    if transfer_line.expiry_date
                    else None,
                    "transfer_id": transfer.id if transfer else None,
                    "transfer_document_no": transfer.document_no if transfer else None,
                    "transfer_status": transfer.status.value if transfer else None,
                    "source_warehouse_id": source_wh.id if source_wh else None,
                    "source_warehouse_name": source_wh.name if source_wh else None,
                    "dest_warehouse_id": dest_wh.id if dest_wh else None,
                    "dest_warehouse_name": dest_wh.name if dest_wh else None,
                }
            )

        return {
            "lot_no": lot_no,
            "trace_chain": trace_chain,
        }

    def get_stock_by_lot(
        self,
        lot_no: str,
        branch_id: str | None = None,
        warehouse_type: str | None = None,
    ) -> list[StockByLotItemDict]:
        """Get current stock balances for a specific lot number.

        Returns stock across warehouses (optionally filtered by branch and warehouse type).
        """
        # Find receipt lines with this lot to get ingredient_ids
        receipt_lines = (
            self.db.query(StockReceiptLine)
            .filter(
                StockReceiptLine.lot_no == lot_no,
                StockReceiptLine.is_deleted.is_(False),
            )
            .all()
        )

        ingredient_ids = list({line.ingredient_id for line in receipt_lines})

        # Find transfer lines with this lot
        transfer_lines = (
            self.db.query(StockTransferLine)
            .filter(
                StockTransferLine.lot_no == lot_no,
                StockTransferLine.is_deleted.is_(False),
            )
            .all()
        )

        ingredient_ids.extend(line.ingredient_id for line in transfer_lines)
        ingredient_ids = list(set(ingredient_ids))

        results: list[StockByLotItemDict] = []

        for ing_id in ingredient_ids:
            # Build query for stock
            query = self.db.query(Stock).filter(
                Stock.ingredient_id == ing_id,
                Stock.is_deleted.is_(False),
            )

            if branch_id or warehouse_type:
                # Join with warehouse to filter
                query = query.join(Warehouse, Stock.warehouse_id == Warehouse.id)
                if branch_id:
                    query = query.filter(Warehouse.branch_id == branch_id)
                if warehouse_type:
                    query = query.filter(Warehouse.warehouse_type == warehouse_type)

            stocks = query.all()

            for stock in stocks:
                warehouse = (
                    self.db.query(Warehouse).filter(Warehouse.id == stock.warehouse_id).first()
                )
                results.append(
                    {
                        "lot_no": lot_no,
                        "ingredient_id": ing_id,
                        "ingredient_name": self.lookup_helper.get_ingredient_name(ing_id),
                        "warehouse_id": stock.warehouse_id,
                        "warehouse_name": warehouse.name if warehouse else None,
                        "warehouse_type": warehouse.warehouse_type.value if warehouse else None,
                        "branch_id": warehouse.branch_id if warehouse else None,
                        "quantity_on_hand": float(stock.quantity_on_hand),
                        "reserved_quantity": float(stock.reserved_quantity),
                        "available_quantity": float(
                            stock.quantity_on_hand - stock.reserved_quantity
                        ),
                        "primary_expiry_date": stock.primary_expiry_date.isoformat()
                        if stock.primary_expiry_date
                        else None,
                    }
                )

        return results
