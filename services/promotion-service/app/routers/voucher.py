"""Voucher router using fastapi-controllers."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.voucher_status import VoucherStatus
from app.schemas.voucher.voucher_create_request import VoucherCreateRequest
from app.schemas.voucher.voucher_response import VoucherResponse
from app.schemas.voucher.voucher_update_request import VoucherUpdateRequest
from app.services.voucher.voucher_service import VoucherService


@router(prefix="/api/v1/vouchers", tags=["Vouchers"])
class VoucherController:
    """Controller for voucher endpoints."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize controller with database session."""
        self.service = VoucherService(db)

    @post("", response_model=VoucherResponse, status_code=status.HTTP_201_CREATED)
    def create_voucher(self, request: VoucherCreateRequest) -> VoucherResponse:
        """Create a new voucher."""
        try:
            voucher = self.service.create_voucher(request)
            return VoucherResponse.model_validate(voucher)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e)) from e

    @get("", response_model=list[VoucherResponse])
    def list_vouchers(
        self,
        campaign_id: str | None = Query(None),
        skip: int = 0,
        limit: int = 100,
        status: VoucherStatus | None = Query(None),
    ) -> list[VoucherResponse]:
        """List vouchers with optional filters."""
        vouchers = self.service.list_vouchers(campaign_id, skip, limit, status)
        return [VoucherResponse.model_validate(v) for v in vouchers]

    @get("/active", response_model=list[VoucherResponse])
    def list_active_vouchers(
        self,
        campaign_id: str | None = Query(None),
        skip: int = 0,
        limit: int = 100,
    ) -> list[VoucherResponse]:
        """List active and valid vouchers."""
        vouchers = self.service.list_active_vouchers(campaign_id, skip, limit)
        return [VoucherResponse.model_validate(v) for v in vouchers]

    @get("/{voucher_id}", response_model=VoucherResponse)
    def get_voucher(self, voucher_id: str) -> VoucherResponse:
        """Get voucher by ID."""
        voucher = self.service.get_voucher(voucher_id)
        if not voucher:
            raise HTTPException(status_code=404, detail="Voucher not found")
        return VoucherResponse.model_validate(voucher)

    @get("/code/{code}", response_model=VoucherResponse)
    def get_voucher_by_code(self, code: str) -> VoucherResponse:
        """Get voucher by code."""
        voucher = self.service.get_voucher_by_code(code)
        if not voucher:
            raise HTTPException(status_code=404, detail="Voucher not found")
        return VoucherResponse.model_validate(voucher)

    @put("/{voucher_id}", response_model=VoucherResponse)
    def update_voucher(self, voucher_id: str, request: VoucherUpdateRequest) -> VoucherResponse:
        """Update voucher."""
        voucher = self.service.update_voucher(voucher_id, request)
        if not voucher:
            raise HTTPException(status_code=404, detail="Voucher not found")
        return VoucherResponse.model_validate(voucher)

    @delete("/{voucher_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_voucher(self, voucher_id: str) -> None:
        """Delete voucher."""
        if not self.service.delete_voucher(voucher_id):
            raise HTTPException(status_code=404, detail="Voucher not found")
