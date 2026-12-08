"""StockTransferController for managing stock transfers between MAIN and KITCHEN warehouses."""

from fastapi import Depends, HTTPException, Query, Request
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN, ORDER_PROCESS
from sqlalchemy.orm import Session
from starlette import status

from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.stock_transfer_status import StockTransferStatus
from app.models.warehouse import Warehouse
from app.schemas.stock.stock_transfer_create_request import StockTransferCreateRequest
from app.schemas.stock.stock_transfer_response import StockTransferResponse
from app.services.stock.stock_transfer_service import StockTransferService


@router(prefix="/api/v1/stock-transfers")
class StockTransferController:
    """Stock transfer endpoints for MAIN to KITCHEN warehouse transfers."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
    ) -> None:
        """Initialize StockTransferController."""
        self.service = StockTransferService(db)
        self.restaurant_client = restaurant_client
        self.auth = AuthGuard(auth_client)

    @post(
        "",
        response_model=StockTransferResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Stock Transfer (DRAFT)",
    )
    async def create_transfer(
        self,
        request: Request,
        payload: StockTransferCreateRequest,
    ) -> StockTransferResponse:
        """Create a new stock transfer from MAIN to ZONE warehouse in DRAFT status."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        # Validate branch scope - source warehouse must be in user's branch
        source_warehouse = self.service.session.get(Warehouse, payload.source_warehouse_id)
        if not source_warehouse:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "SOURCE_WAREHOUSE_NOT_FOUND",
                    "message": "Source warehouse not found",
                },
            )
        self.auth.enforce_branch_scope(
            claims, source_warehouse.branch_id, allow_none_branch_id=False
        )
        return self.service.create_transfer(payload, claims.sub)

    @post(
        "/{transfer_id}/complete",
        response_model=StockTransferResponse,
        summary="Complete Stock Transfer (Ship + Receive)",
    )
    async def complete_transfer(
        self,
        request: Request,
        transfer_id: str,
    ) -> StockTransferResponse:
        """Atomically complete a stock transfer.

        Ship from MAIN, receive at KITCHEN, create ledger entries.
        """
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        try:
            return self.service.complete_transfer(transfer_id, claims.sub)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "TRANSFER_COMPLETE_FAILED", "message": str(e)},
            ) from e

    @post(
        "/{transfer_id}/ship",
        response_model=StockTransferResponse,
        summary="Ship Stock Transfer (DRAFT -> IN_TRANSIT)",
    )
    async def ship_transfer(
        self,
        request: Request,
        transfer_id: str,
    ) -> StockTransferResponse:
        """Manager confirms picking from MAIN warehouse (DRAFT -> IN_TRANSIT)."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        transfer = self.service.get_transfer(transfer_id)
        if not transfer:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TRANSFER_NOT_FOUND", "message": "Stock transfer not found"},
            )
        source_warehouse = self.service.session.get(Warehouse, transfer.source_warehouse_id)
        if source_warehouse:
            self.auth.enforce_branch_scope(
                claims, source_warehouse.branch_id, allow_none_branch_id=False
            )
        try:
            return self.service.ship_transfer(transfer_id, claims.sub)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "TRANSFER_SHIP_FAILED", "message": str(e)},
            ) from e

    @post(
        "/{transfer_id}/receive",
        response_model=StockTransferResponse,
        summary="Receive Stock Transfer (IN_TRANSIT -> RECEIVED)",
    )
    async def receive_transfer(
        self,
        request: Request,
        transfer_id: str,
    ) -> StockTransferResponse:
        """KDS/Manager confirms receipt at ZONE, crediting stock & syncing dish availability."""
        claims = await self.auth.require_any_permission(request, [ORDER_PROCESS, INVENTORY_MAN])
        transfer = self.service.get_transfer(transfer_id)
        if not transfer:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TRANSFER_NOT_FOUND", "message": "Stock transfer not found"},
            )
        dest_warehouse = self.service.session.get(Warehouse, transfer.dest_warehouse_id)
        if dest_warehouse:
            self.auth.enforce_branch_scope(
                claims, dest_warehouse.branch_id, allow_none_branch_id=False
            )
        try:
            result, updated_rows = self.service.receive_transfer(transfer_id, claims.sub)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "TRANSFER_RECEIVE_FAILED", "message": str(e)},
            ) from e

        request_id = getattr(request.state, "request_id", None)
        cookies = dict(request.cookies)
        for row in updated_rows:
            await self.restaurant_client.set_menu_item_availability(
                row.menu_item_id,
                is_available=row.is_available,
                cookies=cookies,
                request_id=str(request_id) if request_id is not None else None,
            )
        return result

    @get(
        "/{transfer_id}",
        response_model=StockTransferResponse,
        summary="Get Stock Transfer by ID",
    )
    async def get_transfer(
        self,
        request: Request,
        transfer_id: str,
    ) -> StockTransferResponse:
        """Get a stock transfer by ID with all lines."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        transfer = self.service.get_transfer(transfer_id)
        if not transfer:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "TRANSFER_NOT_FOUND",
                    "message": "Stock transfer not found",
                },
            )
        # Validate branch scope
        # We need to check the source warehouse branch
        # Use the same session
        source_warehouse = self.service.session.get(Warehouse, transfer.source_warehouse_id)
        if source_warehouse:
            self.auth.enforce_branch_scope(
                claims, source_warehouse.branch_id, allow_none_branch_id=False
            )
        return transfer

    @get(
        "",
        response_model=list[StockTransferResponse],
        summary="List Stock Transfers",
    )
    async def list_transfers(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        transfer_status: str | None = Query(None),
        limit: int = Query(50, ge=1, le=100),
        offset: int = Query(0, ge=0),
    ) -> list[StockTransferResponse]:
        """List stock transfers with optional filters."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch, allow_none_branch_id=False)

        status_enum = None
        if transfer_status:
            try:
                status_enum = StockTransferStatus(transfer_status)
            except ValueError as e:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "INVALID_STATUS",
                        "message": f"Invalid status: {transfer_status}",
                    },
                ) from e

        return self.service.list_transfers(
            branch_id=effective_branch,
            status=status_enum,
            limit=limit,
            offset=offset,
        )
