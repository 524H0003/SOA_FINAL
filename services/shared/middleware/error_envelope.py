"""Standardized error response envelope."""

from uuid import UUID

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException


class ErrorDetail(BaseModel):
    """Individual error detail."""

    code: str
    message: str
    field: str | None = None


class ErrorResponse(BaseModel):
    """Standardized error response envelope."""

    error: str
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)
    request_id: UUID | None = None


def create_error_response(
    request: Request,
    error: str,
    message: str,
    status_code: int,
    details: list[ErrorDetail] | None = None,
) -> JSONResponse:
    """Create a standardized error response."""
    request_id = getattr(request.state, "request_id", None)
    response = ErrorResponse(
        error=error,
        message=message,
        details=details or [],
        request_id=request_id,
    )
    return JSONResponse(
        status_code=status_code,
        content=response.model_dump(mode="json"),
    )


async def validation_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle validation errors with standardized format."""
    if not isinstance(exc, RequestValidationError):
        raise exc
    details = [
        ErrorDetail(
            code="VALIDATION_ERROR",
            message=err["msg"],
            field=".".join(str(loc) for loc in err["loc"]),
        )
        for err in exc.errors()
    ]
    return create_error_response(
        request,
        error="VALIDATION_ERROR",
        message="Request validation failed",
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        details=details,
    )


async def http_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle HTTP exceptions with standardized format."""
    if not isinstance(exc, StarletteHTTPException):
        raise exc
    return create_error_response(
        request,
        error="HTTP_ERROR",
        message=exc.detail,
        status_code=exc.status_code,
    )


async def integrity_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle database integrity errors (e.g., unique constraint violations)."""
    if not isinstance(exc, IntegrityError):
        raise exc
    return create_error_response(
        request,
        error="INTEGRITY_ERROR",
        message="A record with this value already exists",
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        details=[
            ErrorDetail(
                code="DUPLICATE_ENTRY",
                message="A record with this value already exists",
                field=None,
            )
        ],
    )


def register_error_handlers(app: FastAPI) -> None:
    """Register standardized error handlers on a FastAPI app."""
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(IntegrityError, integrity_error_handler)
