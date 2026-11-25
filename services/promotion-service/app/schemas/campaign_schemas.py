"""Pydantic schemas for Campaign, Voucher, and VoucherHold."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.campaign import CampaignStatus, DiscountType
from app.models.voucher import VoucherStatus
from app.models.voucher_hold import VoucherHoldStatus


# Campaign schemas
class CampaignCreateRequest(BaseModel):
    """Request to create a new campaign."""

    code: str = Field(..., min_length=1, max_length=50, examples=["SUMMER2024"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Summer Campaign 2024"])
    description: str | None = Field(None, examples=["20% off all summer items"])
    discount_type: DiscountType = Field(..., examples=[DiscountType.PERCENTAGE])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[1000])
    priority: int = Field(default=0, examples=[10])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])


class CampaignResponse(BaseModel):
    """Campaign response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["SUMMER2024"])
    name: str = Field(..., examples=["Summer Campaign 2024"])
    description: str | None = Field(None, examples=["20% off all summer items"])
    discount_type: DiscountType = Field(..., examples=[DiscountType.PERCENTAGE])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[1000])
    used_count: int = Field(..., examples=[0])
    priority: int = Field(..., examples=[10])
    status: CampaignStatus = Field(..., examples=[CampaignStatus.ACTIVE])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])
    created_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])
    updated_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])

    model_config = ConfigDict(from_attributes=True)


class CampaignUpdateRequest(BaseModel):
    """Request to update a campaign."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    discount_value: Decimal | None = None
    min_order_amount: Decimal | None = None
    max_discount_amount: Decimal | None = None
    usage_limit: int | None = None
    priority: int | None = None
    status: CampaignStatus | None = None
    valid_from: datetime | None = None
    valid_until: datetime | None = None


# Voucher schemas
class VoucherCreateRequest(BaseModel):
    """Request to create a new voucher."""

    campaign_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., min_length=1, max_length=50, examples=["VOUCHER001"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Summer Voucher 1"])
    description: str | None = Field(None, examples=["20% off for VIP customers"])
    discount_type: str = Field(..., examples=["percentage"])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[100])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])


class VoucherResponse(BaseModel):
    """Voucher response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    campaign_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["VOUCHER001"])
    name: str = Field(..., examples=["Summer Voucher 1"])
    description: str | None = Field(None, examples=["20% off for VIP customers"])
    discount_type: str = Field(..., examples=["percentage"])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[100])
    used_count: int = Field(..., examples=[0])
    status: VoucherStatus = Field(..., examples=[VoucherStatus.ACTIVE])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])
    created_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])
    updated_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])

    model_config = ConfigDict(from_attributes=True)


class VoucherUpdateRequest(BaseModel):
    """Request to update a voucher."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    discount_value: Decimal | None = None
    min_order_amount: Decimal | None = None
    max_discount_amount: Decimal | None = None
    usage_limit: int | None = None
    status: VoucherStatus | None = None
    valid_from: datetime | None = None
    valid_until: datetime | None = None


# VoucherHold schemas
class VoucherHoldCreateRequest(BaseModel):
    """Request to create a voucher hold."""

    voucher_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    quote_version: int = Field(..., examples=[1])
    expires_at: datetime = Field(..., examples=["2024-06-15T23:59:59Z"])


class VoucherHoldResponse(BaseModel):
    """Voucher hold response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    voucher_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    quote_version: int = Field(..., examples=[1])
    status: VoucherHoldStatus = Field(..., examples=[VoucherHoldStatus.ACTIVE])
    expires_at: datetime = Field(..., examples=["2024-06-15T23:59:59Z"])
    confirmed_at: datetime | None = Field(None, examples=["2024-06-15T10:00:00Z"])
    consumed_at: datetime | None = Field(None, examples=["2024-06-15T10:30:00Z"])
    released_at: datetime | None = Field(None, examples=["2024-06-15T11:00:00Z"])
    notes: str | None = Field(None, examples=["Hold for order #123"])
    created_at: datetime = Field(..., examples=["2024-06-15T09:00:00Z"])
    updated_at: datetime = Field(..., examples=["2024-06-15T09:00:00Z"])

    model_config = ConfigDict(from_attributes=True)


class VoucherHoldConsumeRequest(BaseModel):
    """Request to consume a voucher hold."""

    hold_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])


class VoucherHoldReleaseRequest(BaseModel):
    """Request to release a voucher hold."""

    hold_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    reason: str | None = Field(None, examples=["Payment failed"])


# Apply promo schemas
class ApplyPromoRequest(BaseModel):
    """Request to apply a promotion code."""

    code: str = Field(..., min_length=1, max_length=50, examples=["SUMMER20"])
    order_amount: Decimal = Field(..., examples=[200000])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    quote_version: int = Field(..., examples=[1])


class ApplyPromoResponse(BaseModel):
    """Response for applying a promotion code."""

    success: bool = Field(..., examples=[True])
    discount_amount: Decimal = Field(..., examples=[40000])
    voucher_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    hold_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    message: str | None = Field(None, examples=["Promotion applied successfully"])


# Promotion usage report schemas
class PromotionUsageReportRequest(BaseModel):
    """Request for promotion usage report."""

    campaign_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    voucher_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    date_from: datetime | None = Field(None, examples=["2024-06-01T00:00:00Z"])
    date_to: datetime | None = Field(None, examples=["2024-06-30T23:59:59Z"])


class PromotionUsageReportResponse(BaseModel):
    """Response for promotion usage report."""

    campaign_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    campaign_name: str | None = Field(None, examples=["Summer Campaign 2024"])
    voucher_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    voucher_code: str | None = Field(None, examples=["VOUCHER001"])
    total_reserved: int = Field(..., examples=[100])
    total_consumed: int = Field(..., examples=[80])
    total_released: int = Field(..., examples=[20])
    total_discount_amount: Decimal = Field(..., examples=[1600000])
    data_as_of: datetime = Field(..., examples=["2024-06-30T23:59:59Z"])
    notes: str | None = Field(None, examples=["Data may have slight delay due to async processing"])
