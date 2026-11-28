"""Prometheus metrics bundle encapsulating RED, reliability, and domain metrics."""

from prometheus_client import CollectorRegistry, Counter, Gauge, Histogram


class MetricsBundle:
    """Per-application Prometheus collector registry and typed metric handles."""

    def __init__(self, registry: CollectorRegistry | None = None) -> None:
        """Create an isolated CollectorRegistry with baseline SOA metrics."""
        self.registry = registry or CollectorRegistry()

        # RED metrics (route-template labels only)
        self.http_requests_total = Counter(
            "http_requests_total",
            "Total HTTP requests by service, method, route template, and status",
            ["service", "method", "path", "status"],
            registry=self.registry,
        )
        self.http_request_errors_total = Counter(
            "http_request_errors_total",
            "Total HTTP 4xx/5xx error requests by service, route template, status, and reason",
            ["service", "method", "path", "status", "reason"],
            registry=self.registry,
        )
        self.http_request_duration_seconds = Histogram(
            "http_request_duration_seconds",
            "HTTP request latency in seconds by service, method, and route template",
            ["service", "method", "path"],
            registry=self.registry,
        )
        self.http_requests_in_progress = Gauge(
            "http_requests_in_progress",
            "HTTP requests currently in progress",
            ["service", "method", "path"],
            registry=self.registry,
        )

        # Reliability metrics
        self.outbox_pending_total = Gauge(
            "outbox_pending_total",
            "Pending outbox records awaiting publication",
            ["service", "event_type"],
            registry=self.registry,
        )
        self.outbox_retry_total = Counter(
            "outbox_retry_total",
            "Total outbox publish retries",
            ["service", "event_type"],
            registry=self.registry,
        )
        self.dlq_messages_total = Counter(
            "dlq_messages_total",
            "Total events routed to the dead letter queue",
            ["service", "event_type", "reason"],
            registry=self.registry,
        )
        self.dedup_duplicates_total = Counter(
            "dedup_duplicates_total",
            "Total duplicate events or requests skipped by deduplication",
            ["consumer", "event_type"],
            registry=self.registry,
        )

        # Domain metrics
        self.orders_confirmed_total = Counter(
            "orders_confirmed_total",
            "Total orders transitioned to CONFIRMED",
            ["branch_id"],
            registry=self.registry,
        )
        self.orders_cancelled_total = Counter(
            "orders_cancelled_total",
            "Total orders cancelled by reason",
            ["reason"],
            registry=self.registry,
        )
        self.payments_succeeded_total = Counter(
            "payments_succeeded_total",
            "Total payment attempts settled as SUCCEEDED",
            ["method", "provider"],
            registry=self.registry,
        )
        self.payments_pending_total = Gauge(
            "payments_pending_total",
            "Payment attempts currently in PENDING_CASH or PAYMENT_PENDING",
            ["status"],
            registry=self.registry,
        )
        self.payment_reconciliation_required_total = Counter(
            "payment_reconciliation_required_total",
            "Total payment attempts requiring manual reconciliation",
            ["reason"],
            registry=self.registry,
        )
        self.stock_holds_active = Gauge(
            "stock_holds_active",
            "Active inventory holds by status",
            ["status"],
            registry=self.registry,
        )
        self.stock_holds_aged_seconds = Histogram(
            "stock_holds_aged_seconds",
            "Age in seconds of protected stock holds",
            ["status"],
            registry=self.registry,
        )
        self.stock_consumed_total = Counter(
            "stock_consumed_total",
            "Total stock holds transitioned to CONSUMED",
            ["branch_id"],
            registry=self.registry,
        )
        self.stock_reconciled_total = Counter(
            "stock_reconciled_total",
            "Total inventory stocktake closes, disposals, and PO receipts",
            ["operation"],
            registry=self.registry,
        )
        self.voucher_holds_active = Gauge(
            "voucher_holds_active",
            "Active voucher holds by status",
            ["status"],
            registry=self.registry,
        )
        self.voucher_consumed_total = Counter(
            "voucher_consumed_total",
            "Total voucher holds transitioned to CONSUMED",
            ["campaign_id"],
            registry=self.registry,
        )
