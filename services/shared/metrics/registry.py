"""Prometheus metrics factory helpers and process-level active bundle accessor."""

from prometheus_client import CollectorRegistry

from shared.metrics.metrics_bundle import MetricsBundle
from shared.metrics.metrics_middleware import MetricsMiddleware

_active_metrics_bundle: MetricsBundle | None = None


def set_active_metrics_bundle(bundle: MetricsBundle | None) -> None:
    """Register the active application MetricsBundle for domain instrumentation."""
    global _active_metrics_bundle  # noqa: PLW0603 - process-scoped Prometheus handle
    _active_metrics_bundle = bundle


def get_active_metrics_bundle() -> MetricsBundle | None:
    """Return the active MetricsBundle when metrics are enabled for this service."""
    return _active_metrics_bundle


def create_metrics_bundle() -> MetricsBundle:
    """Create a fresh isolated MetricsBundle for a FastAPI application."""
    return MetricsBundle()


def create_metrics_registry() -> CollectorRegistry:
    """Create a Prometheus CollectorRegistry populated with standard metrics."""
    return create_metrics_bundle().registry


__all__ = [
    "MetricsBundle",
    "MetricsMiddleware",
    "create_metrics_bundle",
    "create_metrics_registry",
    "get_active_metrics_bundle",
    "set_active_metrics_bundle",
]
