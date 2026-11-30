"""Metrics context management for cross-process metric access."""

from collections.abc import Generator
from contextlib import contextmanager
from contextvars import ContextVar

from shared.metrics.metrics_bundle import MetricsBundle

_metrics_bundle_var: ContextVar[MetricsBundle | None] = ContextVar("metrics_bundle", default=None)


def set_metrics_bundle(bundle: MetricsBundle) -> None:
    """Set the current metrics bundle in context."""
    _metrics_bundle_var.set(bundle)


def reset_metrics_bundle() -> None:
    """Reset the metrics bundle context."""
    _metrics_bundle_var.set(None)


def get_metrics_bundle() -> MetricsBundle | None:
    """Get the current metrics bundle from context."""
    return _metrics_bundle_var.get()


@contextmanager
def metrics_context(bundle: MetricsBundle) -> Generator[None, None, None]:
    """Context manager to set and reset metrics bundle."""
    set_metrics_bundle(bundle)
    try:
        yield
    finally:
        reset_metrics_bundle()
