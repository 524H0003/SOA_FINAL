"""Helper that traces stock back to its receiving documents."""

from sqlalchemy.orm import Session

from app.models.stock_receipt import StockReceipt
from app.models.stock_receipt_line import StockReceiptLine
from app.models.stock_transfer import StockTransfer
from app.models.stock_transfer_line import StockTransferLine
from app.models.supplier import Supplier
from app.schemas.traceability.receipt_chain_item_dict import ReceiptChainItemDict


class TraceabilityReceiptHelper:
    """Build the receipt chain behind a stock record."""

    def __init__(self, db: Session) -> None:
        """Initialize the helper with a database session."""
        self.db = db

    def _find_supplier_by_ref(self, ref: str | None) -> Supplier | None:
        """Resolve an active Supplier by contract_code."""
        if not ref:
            return None
        return (
            self.db.query(Supplier)
            .filter(Supplier.contract_code == ref, Supplier.is_deleted.is_(False))
            .first()
        )

    def _serialize_receipt_line(
        self,
        line: StockReceiptLine,
        receipt: StockReceipt | None,
    ) -> ReceiptChainItemDict:
        """Serialize a StockReceiptLine + header + supplier into ReceiptChainItemDict."""
        supplier = self._find_supplier_by_ref(receipt.supplier_ref if receipt else None)
        return {
            "receipt_id": receipt.id if receipt else None,
            "receipt_document_no": receipt.document_no if receipt else None,
            "receipt_received_at": receipt.received_at.isoformat()
            if receipt and receipt.received_at
            else None,
            "lot_no": line.lot_no,
            "expiry_date": line.expiry_date.isoformat() if line.expiry_date else None,
            "received_qty": float(line.received_qty),
            "unit": line.unit,
            "supplier_code": supplier.contract_code
            if supplier
            else (receipt.supplier_ref if receipt else None),
            "supplier_name": supplier.name if supplier else None,
            "supplier_sku": line.supplier_sku,
            "supplier_item_name": line.supplier_item_name,
        }

    def trace_receipt_chain(
        self, ingredient_id: str, warehouse_id: str
    ) -> list[ReceiptChainItemDict]:
        """Trace back from stock (direct MAIN receipt or ZONE transfer) to receipt lines & supplier."""
        receipt_lines = (
            self.db.query(StockReceiptLine)
            .join(StockReceipt, StockReceiptLine.receipt_id == StockReceipt.id)
            .filter(
                StockReceiptLine.ingredient_id == ingredient_id,
                StockReceipt.warehouse_id == warehouse_id,
                StockReceiptLine.is_deleted.is_(False),
                StockReceipt.is_deleted.is_(False),
            )
            .order_by(StockReceipt.received_at.desc())
            .all()
        )

        chain: list[ReceiptChainItemDict] = []
        for line in receipt_lines:
            receipt = self.db.query(StockReceipt).filter(StockReceipt.id == line.receipt_id).first()
            chain.append(self._serialize_receipt_line(line, receipt))
        if chain:
            return chain

        # Follow MAIN -> ZONE transfers landing in this operational warehouse
        transfer_rows = (
            self.db.query(StockTransferLine, StockTransfer)
            .join(StockTransfer, StockTransferLine.transfer_id == StockTransfer.id)
            .filter(
                StockTransferLine.ingredient_id == ingredient_id,
                StockTransfer.dest_warehouse_id == warehouse_id,
                StockTransferLine.is_deleted.is_(False),
                StockTransfer.is_deleted.is_(False),
            )
            .order_by(StockTransfer.requested_at.desc())
            .all()
        )
        seen_receipt_line_ids: set[str] = set()
        for tline, transfer in transfer_rows:
            matched_lines = (
                self.db.query(StockReceiptLine)
                .join(StockReceipt, StockReceiptLine.receipt_id == StockReceipt.id)
                .filter(
                    StockReceiptLine.ingredient_id == ingredient_id,
                    StockReceipt.warehouse_id == transfer.source_warehouse_id,
                    StockReceiptLine.lot_no == tline.lot_no,
                    StockReceiptLine.is_deleted.is_(False),
                    StockReceipt.is_deleted.is_(False),
                )
                .order_by(StockReceipt.received_at.desc())
                .all()
            )
            if not matched_lines:
                matched_lines = (
                    self.db.query(StockReceiptLine)
                    .join(StockReceipt, StockReceiptLine.receipt_id == StockReceipt.id)
                    .filter(
                        StockReceiptLine.ingredient_id == ingredient_id,
                        StockReceipt.warehouse_id == transfer.source_warehouse_id,
                        StockReceiptLine.is_deleted.is_(False),
                        StockReceipt.is_deleted.is_(False),
                    )
                    .order_by(StockReceipt.received_at.desc())
                    .all()
                )
            for rline in matched_lines:
                if rline.id in seen_receipt_line_ids:
                    continue
                seen_receipt_line_ids.add(rline.id)
                receipt = (
                    self.db.query(StockReceipt).filter(StockReceipt.id == rline.receipt_id).first()
                )
                chain.append(self._serialize_receipt_line(rline, receipt))
            if not matched_lines:
                supplier = self._find_supplier_by_ref(tline.lot_no)
                chain.append(
                    {
                        "receipt_id": transfer.id,
                        "receipt_document_no": transfer.document_no,
                        "receipt_received_at": (
                            transfer.received_at.isoformat()
                            if transfer.received_at
                            else transfer.requested_at.isoformat()
                        ),
                        "lot_no": tline.lot_no,
                        "expiry_date": tline.expiry_date.isoformat() if tline.expiry_date else None,
                        "received_qty": float(tline.received_qty or tline.requested_qty),
                        "unit": tline.unit,
                        "supplier_code": supplier.contract_code if supplier else tline.lot_no,
                        "supplier_name": supplier.name if supplier else None,
                        "supplier_sku": None,
                        "supplier_item_name": None,
                    }
                )
        return chain
