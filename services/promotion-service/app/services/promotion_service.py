"""Promotion service layer."""

from typing import List, Optional
from decimal import Decimal
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.promotion import Promotion, PromotionType
from app.schemas.promotion_schemas import PromotionCreateRequest, PromotionUpdateRequest

class PromotionService:
    """Service for promotion operations."""

    def __init__(self, db: Session):
        self.db = db

    def create_promotion(self, request: PromotionCreateRequest) -> Promotion:
        """Create a new promotion."""
        promotion = Promotion(
            code=request.code,
            name=request.name,
            description=request.description,
            type=request.type.value,
            value=request.value,
            min_order_amount=request.min_order_amount,
            max_discount_amount=request.max_discount_amount,
            usage_limit=request.usage_limit,
            valid_from=request.valid_from,
            valid_until=request.valid_until,
        )
        self.db.add(promotion)
        self.db.commit()
        self.db.refresh(promotion)
        return promotion

    def get_promotion(self, promotion_id: str) -> Optional[Promotion]:
        """Get promotion by ID."""
        return self.db.query(Promotion).filter(Promotion.id == promotion_id).first()

    def get_promotion_by_code(self, code: str) -> Optional[Promotion]:
        """Get promotion by code."""
        return self.db.query(Promotion).filter(Promotion.code == code).first()

    def list_promotions(self, skip: int = 0, limit: int = 100) -> List[Promotion]:
        """List all promotions with pagination."""
        return self.db.query(Promotion).offset(skip).limit(limit).all()

    def list_active_promotions(self, skip: int = 0, limit: int = 100) -> List[Promotion]:
        """List active and valid promotions."""
        now = datetime.now(timezone.utc)
        return (
            self.db.query(Promotion)
            .filter(
                Promotion.is_active == True,
                Promotion.valid_from <= now,
                Promotion.valid_until >= now,
            )
            .offset(skip)
            .limit(limit)
            .all()
        )

    def update_promotion(self, promotion_id: str, request: PromotionUpdateRequest) -> Optional[Promotion]:
        """Update promotion fields."""
        promotion = self.get_promotion(promotion_id)
        if promotion:
            update_data = request.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                if hasattr(promotion, key):
                    if key == "type" and isinstance(value, PromotionType):
                        setattr(promotion, key, value.value)
                    else:
                        setattr(promotion, key, value)
            self.db.commit()
            self.db.refresh(promotion)
        return promotion

    def increment_usage(self, promotion_id: str) -> Optional[Promotion]:
        """Increment promotion usage count."""
        promotion = self.get_promotion(promotion_id)
        if promotion:
            promotion.used_count += 1
            self.db.commit()
            self.db.refresh(promotion)
        return promotion

    def delete_promotion(self, promotion_id: str) -> bool:
        """Delete promotion."""
        promotion = self.get_promotion(promotion_id)
        if promotion:
            self.db.delete(promotion)
            self.db.commit()
            return True
        return False