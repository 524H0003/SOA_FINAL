"""ReviewSummaryResponse schema for GET /api/v1/reviews (UC-041)."""

from app.schemas.review.review_response import ReviewResponse
from pydantic import BaseModel


class ReviewSummaryResponse(BaseModel):
    """Branch review list with total count and average rating."""

    items: list[ReviewResponse]
    total: int
    average_rating: float
