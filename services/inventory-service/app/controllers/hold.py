"""HoldController implementing UC-027 atomic BOM holds and UC-028 lifecycle transitions."""

from fastapi import Depends, Header, Query, Request, Response, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.clients.payment_client import PaymentClient, get_payment_client
from app.core.database import get_db
from app.schemas.hold.hold_action_request import HoldActionRequest
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_response import HoldResponse
from app.services.hold.hold_service import HoldService


@router(prefix="/api/v1/holds")
class HoldController:
    """Service-to-service checkout reservation and hold transition endpoints (UC-027, UC-028)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        payment_client: PaymentClient = Depends(get_payment_client),
    ) -> None:
        """Initialize HoldController."""
        self.service = HoldService(db, payment_client=payment_client)

    @post(
        "",
        response_model=HoldResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Reserve BOM Ingredients Atomically (UC-027)",
    )
    async def create_hold(
        self,
        body: HoldCreateRequest,
        response: Response,
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> HoldResponse:
        """Create an atomic idempotent checkout reservation across active dish BOMs."""
        hold, created = self.service.create_hold(body, idempotency_key=idempotency_key)
        if not created:
            response.status_code = status.HTTP_200_OK
        return hold

    @get("", response_model=list[HoldResponse], summary="List Stock Holds")
    async def list_holds(
        self,
        order_id: str | None = Query(None),
        branch_id: str | None = Query(None),
    ) -> list[HoldResponse]:
        """List grouped stock holds filtered by order_id or branch_id."""
        return self.service.list_holds(order_id=order_id, branch_id=branch_id)

    @get("/{hold_id}", response_model=HoldResponse, summary="Get Stock Hold")
    async def get_hold(self, hold_id: str) -> HoldResponse:
        """Retrieve a grouped stock hold by ID."""
        return self.service.get_hold(hold_id)

    @post(
        "/{hold_id}/protect",
        response_model=HoldResponse,
        summary="Protect Hold as PAYMENT_PENDING (UC-028)",
    )
    async def protect_hold(
        self,
        hold_id: str,
        body: HoldActionRequest | None = None,
    ) -> HoldResponse:
        """Transition an active RESERVED hold to PAYMENT_PENDING before charging."""
        return self.service.protect_hold(hold_id, body)

    @post(
        "/{hold_id}/consume",
        response_model=HoldResponse,
        summary="Consume Hold After Verified Payment (UC-028)",
    )
    async def consume_hold(
        self,
        hold_id: str,
        body: HoldActionRequest | None = None,
    ) -> HoldResponse:
        """Mark hold CONSUMED and record StockConsumed outbox event."""
        return self.service.consume_hold(hold_id, body)

    @post(
        "/{hold_id}/release",
        response_model=HoldResponse,
        summary="Release Unconsumed Hold (UC-028)",
    )
    async def release_hold(
        self,
        hold_id: str,
        body: HoldActionRequest | None = None,
    ) -> HoldResponse:
        """Release an unconsumed hold, restore available stock, and record StockHoldReleased."""
        return self.service.release_hold(hold_id, body)

    @post(
        "/expire",
        response_model=dict[str, int],
        summary="Conditionally Expire Overdue Holds (UC-028)",
    )
    async def expire_holds(self, request: Request) -> dict[str, int]:
        """Expire overdue RESERVED holds only when Payment Service confirms no unclear payment."""
        request_id = getattr(request.state, "request_id", None)
        return await self.service.expire_holds(
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )
