"""Hold controller providing CRUD and state transition operations for holds."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.hold.hold_confirm_request import HoldConfirmRequest
from app.schemas.hold.hold_consume_request import HoldConsumeRequest
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_release_request import HoldReleaseRequest
from app.schemas.hold.hold_response import HoldResponse
from app.services.hold.hold_service import HoldService


@router(prefix="/holds", tags=["Holds"])
class HoldController:
    """Hold controller for managing hold operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the hold controller."""
        self.holdService = HoldService(db)

    @post(
        "",
        response_model=HoldResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Hold",
    )
    def create_hold(self, request: HoldCreateRequest) -> HoldResponse:
        """Create a new hold."""
        try:
            hold = self.holdService.create_hold(request)
            return HoldResponse.model_validate(hold)
        except ValueError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e

    @get(
        "",
        response_model=list[HoldResponse],
        summary="List All Holds",
    )
    def list_holds(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[HoldResponse]:
        """List all holds."""
        holds = self.holdService.list_holds(skip, limit)
        return [HoldResponse.model_validate(h) for h in holds]

    @get(
        "/{hold_id}",
        response_model=HoldResponse,
        summary="Get Hold by ID",
    )
    def get_hold(self, hold_id: str) -> HoldResponse:
        """Get hold by ID."""
        hold = self.holdService.get_hold(hold_id)
        if not hold:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hold not found")
        return HoldResponse.model_validate(hold)

    @get(
        "/order/{order_id}",
        response_model=list[HoldResponse],
        summary="Get Holds by Order ID",
    )
    def get_holds_by_order(self, order_id: str) -> list[HoldResponse]:
        """Get all holds for an order."""
        holds = self.holdService.get_holds_by_order(order_id)
        return [HoldResponse.model_validate(h) for h in holds]

    @post(
        "/{hold_id}/confirm",
        response_model=HoldResponse,
        summary="Confirm Hold",
    )
    def confirm_hold(self, hold_id: str, request: HoldConfirmRequest) -> HoldResponse:
        """Confirm a hold."""
        request.hold_id = hold_id
        hold = self.holdService.confirm_hold(request)
        if not hold:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hold not found or not active",
            )
        return HoldResponse.model_validate(hold)

    @post(
        "/{hold_id}/release",
        response_model=HoldResponse,
        summary="Release Hold",
    )
    def release_hold(self, hold_id: str, request: HoldReleaseRequest) -> HoldResponse:
        """Release a hold."""
        request.hold_id = hold_id
        hold = self.holdService.release_hold(request)
        if not hold:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hold not found or not active/pending",
            )
        return HoldResponse.model_validate(hold)

    @post(
        "/{hold_id}/consume",
        response_model=HoldResponse,
        summary="Consume Hold",
    )
    def consume_hold(self, hold_id: str, request: HoldConsumeRequest) -> HoldResponse:
        """Consume a hold."""
        request.hold_id = hold_id
        hold = self.holdService.consume_hold(request)
        if not hold:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hold not found or not payment_pending",
            )
        return HoldResponse.model_validate(hold)

    @post(
        "/expire",
        response_model=dict[str, int],
        summary="Expire Holds",
    )
    def expire_holds(self) -> dict[str, int]:
        """Expire holds that have passed their expiry time."""
        count = self.holdService.expire_holds()
        return {"expired_count": count}
