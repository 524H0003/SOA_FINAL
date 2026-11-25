"""Stocktake controller providing CRUD operations for stocktakes."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.stock.stocktake_create_request import StocktakeCreateRequest
from app.schemas.stock.stocktake_response import StocktakeResponse
from app.services.stock.stocktake_service import StocktakeService


@router(prefix="/stocktakes", tags=["Stocktakes"])
class StocktakeController:
    """Stocktake controller for managing stocktake operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the stocktake controller."""
        self.stocktakeService = StocktakeService(db)

    @post(
        "",
        response_model=StocktakeResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Stocktake",
    )
    def create_stocktake(self, request: StocktakeCreateRequest) -> StocktakeResponse:
        """Create a new stocktake."""
        stocktake = self.stocktakeService.create_stocktake(request)
        return StocktakeResponse.model_validate(stocktake)

    @get(
        "",
        response_model=list[StocktakeResponse],
        summary="List All Stocktakes",
    )
    def list_stocktakes(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[StocktakeResponse]:
        """List all stocktakes."""
        stocktakes = self.stocktakeService.list_stocktakes(skip, limit)
        return [StocktakeResponse.model_validate(s) for s in stocktakes]

    @get(
        "/{stocktake_id}",
        response_model=StocktakeResponse,
        summary="Get Stocktake by ID",
    )
    def get_stocktake(self, stocktake_id: str) -> StocktakeResponse:
        """Get stocktake by ID."""
        stocktake = self.stocktakeService.get_stocktake(stocktake_id)
        if not stocktake:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stocktake not found")
        return StocktakeResponse.model_validate(stocktake)

    @post(
        "/{stocktake_id}/approve",
        response_model=StocktakeResponse,
        summary="Approve Stocktake",
    )
    def approve_stocktake(self, stocktake_id: str) -> StocktakeResponse:
        """Approve a stocktake."""
        stocktake = self.stocktakeService.approve_stocktake(stocktake_id)
        if not stocktake:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Stocktake not found or not pending",
            )
        return StocktakeResponse.model_validate(stocktake)

    @post(
        "/{stocktake_id}/reject",
        response_model=StocktakeResponse,
        summary="Reject Stocktake",
    )
    def reject_stocktake(self, stocktake_id: str) -> StocktakeResponse:
        """Reject a stocktake."""
        stocktake = self.stocktakeService.reject_stocktake(stocktake_id)
        if not stocktake:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Stocktake not found or not pending",
            )
        return StocktakeResponse.model_validate(stocktake)
