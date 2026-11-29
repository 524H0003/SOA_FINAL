"""HoldCalculator helper computing BOM ingredient requirements, hashes, and serialization."""

import hashlib
import json
from datetime import UTC, datetime
from decimal import Decimal

from fastapi import HTTPException, status
from shared.metrics.registry import get_active_metrics_bundle
from sqlalchemy.orm import Session

from app.models.hold_status import HoldStatus
from app.models.ingredient import Ingredient
from app.models.recipe import Recipe
from app.models.recipe_item import RecipeItem
from app.models.stock_hold import StockHold
from app.models.warehouse import Warehouse
from app.schemas.hold.hold_action_request import HoldActionRequest
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_line_response import HoldLineResponse
from app.schemas.hold.hold_response import HoldResponse
from app.services.recipe.recipe_service import convert_quantity


class HoldCalculator:
    """Stateless BOM expansion, payload fingerprinting, and hold-group serialization."""

    @staticmethod
    def ensure_utc(value: datetime) -> datetime:
        """Normalize naive SQLite datetimes to timezone-aware UTC."""
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value

    @staticmethod
    def compute_payload_hash(data: HoldCreateRequest) -> str:
        """Compute deterministic SHA-256 fingerprint for idempotent hold checks."""
        canonical = {
            "branch_id": data.branch_id,
            "order_id": data.order_id,
            "quote_version": data.quote_version,
            "items": sorted(
                [
                    {
                        "menu_item_id": item.menu_item_id,
                        "quantity": item.quantity,
                        "quantity_factor": str(item.quantity_factor),
                    }
                    for item in data.items
                ],
                key=lambda x: (str(x["menu_item_id"]), int(str(x["quantity"]))),
            ),
        }
        return hashlib.sha256(json.dumps(canonical, sort_keys=True).encode("utf-8")).hexdigest()

    @staticmethod
    def serialize_group(holds: list[StockHold]) -> HoldResponse:
        """Serialize a non-empty list of StockHold rows sharing a hold_group_id."""
        first = holds[0]
        return HoldResponse(
            hold_id=first.hold_group_id,
            warehouse_id=first.warehouse_id,
            order_id=first.reference_id,
            quote_version=first.quote_version,
            status=first.status,
            expires_at=first.expires_at,
            consumed_at=first.consumed_at,
            released_at=first.released_at,
            lines=[HoldLineResponse.model_validate(h) for h in holds],
        )

    @staticmethod
    def verify_guard(hold: StockHold, data: HoldActionRequest | None) -> None:
        """Verify optional order_id and quote_version guards against a hold."""
        if data is None:
            return
        if data.order_id is not None and hold.reference_id != data.order_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "HOLD_ORDER_MISMATCH", "message": "Hold order_id mismatch"},
            )
        if data.quote_version is not None and hold.quote_version != data.quote_version:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "HOLD_QUOTE_MISMATCH", "message": "Hold quote_version mismatch"},
            )

    @staticmethod
    def calculate_requirements(db: Session, data: HoldCreateRequest) -> dict[str, Decimal]:
        """Expand active BOM recipes for all dishes and aggregate ingredient quantities."""
        requirements: dict[str, Decimal] = {}
        for dish in data.items:
            recipe = (
                db.query(Recipe)
                .filter(
                    Recipe.menu_item_id == dish.menu_item_id,
                    Recipe.is_active.is_(True),
                    Recipe.is_deleted.is_(False),
                )
                .first()
            )
            if recipe is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail={
                        "code": "BOM_NOT_FOUND",
                        "message": f"Active BOM not found for menu item '{dish.menu_item_id}'",
                    },
                )
            recipe_items = (
                db.query(RecipeItem)
                .filter(RecipeItem.recipe_id == recipe.id, RecipeItem.is_deleted.is_(False))
                .all()
            )
            if not recipe_items:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail={
                        "code": "BOM_EMPTY",
                        "message": f"Active BOM for menu item '{dish.menu_item_id}' has no items",
                    },
                )
            multiplier = Decimal(dish.quantity) * dish.quantity_factor
            for line in recipe_items:
                ingredient = (
                    db.query(Ingredient)
                    .filter(Ingredient.id == line.ingredient_id, Ingredient.is_deleted.is_(False))
                    .first()
                )
                if ingredient is None:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                        detail={
                            "code": "BOM_INGREDIENT_MISSING",
                            "message": f"BOM ingredient '{line.ingredient_id}' unavailable",
                        },
                    )
                needed = convert_quantity(
                    line.quantity_per_unit * multiplier,
                    line.unit,
                    ingredient.unit,
                )
                requirements[ingredient.id] = requirements.get(ingredient.id, Decimal("0")) + needed
        return requirements

    @staticmethod
    def record_hold_metrics(
        db: Session,
        holds: list[StockHold],
        *,
        from_status: HoldStatus | None,
        to_status: HoldStatus,
        now: datetime,
    ) -> None:
        """Record Prometheus gauge/histogram/counter updates for stock hold transitions."""
        metrics = get_active_metrics_bundle()
        if metrics is None or not holds:
            return
        if from_status is not None:
            metrics.stock_holds_active.labels(status=from_status.value).dec()
        if to_status in {HoldStatus.RESERVED, HoldStatus.PAYMENT_PENDING}:
            metrics.stock_holds_active.labels(status=to_status.value).inc()
        if to_status in {HoldStatus.CONSUMED, HoldStatus.RELEASED, HoldStatus.EXPIRED}:
            created_at = holds[0].created_at
            if created_at is not None:
                age = max(0.0, (now - HoldCalculator.ensure_utc(created_at)).total_seconds())
                metrics.stock_holds_aged_seconds.labels(status=to_status.value).observe(age)
        if to_status == HoldStatus.CONSUMED:
            branch_id = (
                db.query(Warehouse.branch_id)
                .filter(Warehouse.id == holds[0].warehouse_id)
                .scalar()
            )
            metrics.stock_consumed_total.labels(
                branch_id=str(branch_id or holds[0].warehouse_id)
            ).inc()
