"""Promotion router using fastapi-controllers."""

from typing import List
from decimal import Decimal
from fastapi import Depends, HTTPException, status
from fastapi_controllers import Controller, get, post, put, delete
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.promotion_schemas import (
    PromotionCreateRequest,
    PromotionResponse,
    PromotionUpdateRequest,
)
from app.services.promotion_service import PromotionService

class PromotionController(Controller):
    """Controller for promotion endpoints."""

    prefix = "/promotions"
    tags = ["Promotions"]

    def __init__(self, db: Session = Depends(get_db)):
        self.service = PromotionService(db)

    @post("", response_model=PromotionResponse, status_code=status.HTTP_201_CREATED)
    def create_promotion(self, request: PromotionCreateRequest) -> PromotionResponse:
        """Create a new promotion."""
        promotion = self.service.create_promotion(request)
        return PromotionResponse.model_validate(promotion)

    @get("", response_model=List[PromotionResponse])
    def list_promotions(self, skip: int = 0, limit: int = 100) -> List[PromotionResponse]:
        """List all promotions."""
        promotions = self.service.list_promotions(skip, limit)
        return [PromotionResponse.model_validate(p) for p in promotions]

    @get("/active", response_model=List[PromotionResponse])
    def list_active_promotions(self, skip: int = 0, limit: int = 100) -> List[PromotionResponse]:
        """List active and valid promotions."""
        promotions = self.service.list_active_promotions(skip, limit)
        return [PromotionResponse.model_validate(p) for p in promotions]

    @get("/{promotion_id}", response_model=PromotionResponse)
    def get_promotion(self, promotion_id: str) -> PromotionResponse:
        """Get promotion by ID."""
        promotion = self.service.get_promotion(promotion_id)
        if not promotion:
            raise HTTPException(status_code=404, detail="Promotion not found")
        return PromotionResponse.model_validate(promotion)

    @get("/code/{code}", response_model=PromotionResponse)
    def get_promotion_by_code(self, code: str) -> PromotionResponse:
        """Get promotion by code."""
        promotion = self.service.get_promotion_by_code(code)
        if not promotion:
            raise HTTPException(status_code=404, detail="Promotion not found")
        return PromotionResponse.model_validate(promotion)

    @put("/{promotion_id}", response_model=PromotionResponse)
    def update_promotion(self, promotion_id: str, request: PromotionUpdateRequest) -> PromotionResponse:
        """Update promotion."""
        promotion = self.service.update_promotion(promotion_id, request)
        if not promotion:
            raise HTTPException(status_code=404, detail="Promotion not found")
        return PromotionResponse.model_validate(promotion)

    @post("/{promotion_id}/use", response_model=PromotionResponse)
    def use_promotion(self, promotion_id: str) -> PromotionResponse:
        """Increment promotion usage count."""
        promotion = self.service.increment_usage(promotion_id)
        if not promotion:
            raise HTTPException(status_code=404, detail="Promotion not found")
        return PromotionResponse.model_validate(promotion)

    @delete("/{promotion_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_promotion(self, promotion_id: str) -> None:
        """Delete promotion."""
        if not self.service.delete_promotion(promotion_id):
            raise HTTPException(status_code=404, detail="Promotion not found")