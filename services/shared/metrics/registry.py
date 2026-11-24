"""Prometheus metrics registry and middleware for RED + reliability metrics."""

from collections.abc import Awaitable, Callable

from prometheus_client import CollectorRegistry, Counter, Gauge, Histogram
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response
from starlette.types import ASGIApp

# Module-level metrics (created when registry is created)
_http_requests_total: Counter | None = None
_http_request_duration_seconds: Histogram | None = None
_http_requests_in_progress: Gauge | None = None


def create_metrics_registry() -> CollectorRegistry:
    """Create a Prometheus collector registry with standard metrics."""
    global _http_requests_total, _http_request_duration_seconds, _http_requests_in_progress

    registry = CollectorRegistry()

    # RED metrics
    _http_requests_total = Counter(
        "http_requests_total",
        "Total HTTP requests",
        ["method", "path", "status"],
        registry=registry,
    )
    _http_request_duration_seconds = Histogram(
        "http_request_duration_seconds",
        "HTTP request duration in seconds",
        ["method", "path"],
        registry=registry,
    )
    _http_requests_in_progress = Gauge(
        "http_requests_in_progress",
        "HTTP requests currently in progress",
        ["method", "path"],
        registry=registry,
    )

    # Reliability metrics
    Counter(
        "outbox_events_total",
        "Total outbox events",
        ["status", "event_type"],
        registry=registry,
    )
    Counter(
        "outbox_retry_total",
        "Total outbox retries",
        ["event_type"],
        registry=registry,
    )
    Counter(
        "dlq_events_total",
        "Total dead letter queue events",
        ["event_type"],
        registry=registry,
    )
    Counter(
        "dedup_events_total",
        "Total deduplicated events",
        ["consumer", "event_type"],
        registry=registry,
    )
    Counter(
        "email_delivery_total",
        "Total email delivery attempts",
        ["status", "template"],
        registry=registry,
    )

    return registry


class MetricsMiddleware(BaseHTTPMiddleware):
    """Middleware to collect RED metrics."""

    def __init__(self, app: ASGIApp, registry: CollectorRegistry) -> None:
        """Initialize the metrics middleware."""
        super().__init__(app)
        self.registry = registry

    async def dispatch(
        self, request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        """Process the request and collect metrics."""
        method = request.method
        path = request.url.path

        # Increment in-progress
        if _http_requests_in_progress:
            _http_requests_in_progress.labels(method=method, path=path).inc()

        import time

        start_time = time.perf_counter()

        try:
            response = await call_next(request)
            status_code = response.status_code
            return response
        except Exception:
            status_code = 500
            raise
        finally:
            duration = time.perf_counter() - start_time

            # Decrement in-progress
            if _http_requests_in_progress:
                _http_requests_in_progress.labels(method=method, path=path).dec()

            # Record duration
            if _http_request_duration_seconds:
                _http_request_duration_seconds.labels(method=method, path=path).observe(duration)

            # Record total
            if _http_requests_total:
                _http_requests_total.labels(method=method, path=path, status=str(status_code)).inc()
