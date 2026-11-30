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

    # --- Typed emit methods for domain/reliability metrics ---

    def record_order_confirmed(self, branch_id: str) -> None:
        """Increment orders_confirmed_total for a branch."""
        self.orders_confirmed_total.labels(branch_id=branch_id).inc()

    def record_order_cancelled(self, reason: str) -> None:
        """Increment orders_cancelled_total for a reason."""
        self.orders_cancelled_total.labels(reason=reason).inc()

    def record_payment_succeeded(self, method: str, provider: str) -> None:
        """Increment payments_succeeded_total for a method/provider."""
        self.payments_succeeded_total.labels(method=method, provider=provider).inc()

    def set_payments_pending(self, status: str, count: int) -> None:
        """Set payments_pending_total gauge for a status."""
        self.payments_pending_total.labels(status=status).set(count)

    def record_payment_reconciliation_required(self, reason: str) -> None:
        """Increment payment_reconciliation_required_total for a reason."""
        self.payment_reconciliation_required_total.labels(reason=reason).inc()

    def set_stock_holds_active(self, status: str, count: int) -> None:
        """Set stock_holds_active gauge for a status."""
        self.stock_holds_active.labels(status=status).set(count)

    def observe_stock_hold_age(self, status: str, age_seconds: float) -> None:
        """Observe stock_holds_aged_seconds for a status."""
        self.stock_holds_aged_seconds.labels(status=status).observe(age_seconds)

    def record_stock_consumed(self, branch_id: str) -> None:
        """Increment stock_consumed_total for a branch."""
        self.stock_consumed_total.labels(branch_id=branch_id).inc()

    def record_stock_reconciled(self, operation: str) -> None:
        """Increment stock_reconciled_total for an operation."""
        self.stock_reconciled_total.labels(operation=operation).inc()

    def set_voucher_holds_active(self, status: str, count: int) -> None:
        """Set voucher_holds_active gauge for a status."""
        self.voucher_holds_active.labels(status=status).set(count)

    def record_voucher_consumed(self, campaign_id: str) -> None:
        """Increment voucher_consumed_total for a campaign."""
        self.voucher_consumed_total.labels(campaign_id=campaign_id).inc()

    def record_outbox_retry(self, service: str, event_type: str) -> None:
        """Increment outbox_retry_total for a service/event_type."""
        self.outbox_retry_total.labels(service=service, event_type=event_type).inc()

    def record_dlq_message(self, service: str, event_type: str, reason: str) -> None:
        """Increment dlq_messages_total for a service/event_type/reason."""
        self.dlq_messages_total.labels(service=service, event_type=event_type, reason=reason).inc()

    def record_dedup_duplicate(self, consumer: str, event_type: str) -> None:
        """Increment dedup_duplicates_total for a consumer/event_type."""
        self.dedup_duplicates_total.labels(consumer=consumer, event_type=event_type).inc()
