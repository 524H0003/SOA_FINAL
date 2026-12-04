"""ReviewCreateRequest schema for POST /api/v1/reviews (UC-041)."""

import re

from pydantic import BaseModel, ConfigDict, Field, model_validator

_VN_PHONE_RE = re.compile(r"^(0|\+84)[0-9]{8,10}$")


class ReviewCreateRequest(BaseModel):
    """Customer dining feedback payload validated against UC-041 constraints."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    table_number: str | None = Field(default=None, max_length=20)
    order_id: str | None = Field(default=None, max_length=36)
    customer_name: str | None = Field(default=None, max_length=100)
    customer_phone: str | None = Field(default=None, max_length=20)
    rating: int = Field(..., ge=1, le=5)
    topic: str = Field(..., min_length=1, max_length=50)
    comment: str | None = Field(default=None, max_length=2000)

    model_config = ConfigDict(extra="forbid")

    @model_validator(mode="after")
    def validate_contact_for_low_rating(self) -> "ReviewCreateRequest":
        """Require customer name and valid phone when rating is 3 stars or lower."""
        name = (self.customer_name or "").strip()
        phone = (self.customer_phone or "").strip()
        if self.rating <= 3:
            if not name:
                raise ValueError("Vui lòng nhập họ tên để nhà hàng liên hệ hỗ trợ.")
            if not phone:
                raise ValueError("Vui lòng nhập số điện thoại để nhà hàng liên hệ hỗ trợ.")
        if phone and not _VN_PHONE_RE.match(phone.replace(" ", "")):
            raise ValueError("Số điện thoại không đúng định dạng Việt Nam.")
        self.customer_name = name or None
        self.customer_phone = phone.replace(" ", "") if phone else None
        return self
