"""Helper that traces stock back to its receiving documents."""

from sqlalchemy.orm import Session

from app.models.stock_receipt import StockReceipt
from app.models.stock_receipt_line import StockReceiptLine
from app.models.supplier import Supplier
from app.schemas.traceability.receipt_chain_item_dict import ReceiptChainItemDict


class TraceabilityReceiptHelper:
    """Build the receipt chain behind a stock record."""

    def __init__(self, db: Session) -> None:
        """Initialize the helper with a database session."""
        self.db = db

    def trace_receipt_chain(
        self, ingredient_id: str, warehouse_id: str
    ) -> list[ReceiptChainItemDict]:
        """Trace back from stock to receipt lines and supplier."""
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

            chain.append(
                {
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
                    else receipt.supplier_ref
                    if receipt
                    else None,
                    "supplier_name": supplier.name if supplier else None,
                }
            )

        return chain
