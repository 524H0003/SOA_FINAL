"""StocktakeService definition."""

from sqlalchemy.orm import Session

from app.models.stocktake import Stocktake
from app.schemas.stock.stocktake_create_request import StocktakeCreateRequest


class StocktakeService:
    """Service for stocktake operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stocktake(self, request: StocktakeCreateRequest) -> Stocktake:
        """Create a new stocktake."""
        variance = request.counted_quantity - request.book_quantity
        stocktake = Stocktake(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            counted_quantity=request.counted_quantity,
            book_quantity=request.book_quantity,
            variance=variance,
            unit=request.unit,
            status="pending",
            notes=request.notes,
        )
        self.db.add(stocktake)
        self.db.commit()
        self.db.refresh(stocktake)
        return stocktake

    def get_stocktake(self, stocktake_id: str) -> Stocktake | None:
        """Get stocktake by ID."""
        return self.db.query(Stocktake).filter(Stocktake.id == stocktake_id).first()

    def list_stocktakes(self, skip: int = 0, limit: int = 100) -> list[Stocktake]:
        """List all stocktakes with pagination."""
        return self.db.query(Stocktake).offset(skip).limit(limit).all()

    def approve_stocktake(self, stocktake_id: str) -> Stocktake | None:
        """Approve a stocktake and create adjustment."""
        stocktake = self.get_stocktake(stocktake_id)
        if stocktake and stocktake.status == "pending":
            stocktake.status = "approved"
            self.db.commit()
            self.db.refresh(stocktake)
        return stocktake

    def reject_stocktake(self, stocktake_id: str) -> Stocktake | None:
        """Reject a stocktake."""
        stocktake = self.get_stocktake(stocktake_id)
        if stocktake and stocktake.status == "pending":
            stocktake.status = "rejected"
            self.db.commit()
            self.db.refresh(stocktake)
        return stocktake
