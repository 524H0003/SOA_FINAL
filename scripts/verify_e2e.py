"""Zero-dependency E2E smoke verifier for the Docker Compose SOA stack."""

from __future__ import annotations

import argparse
import base64
import http.client
import json
import os
import sys
from dataclasses import dataclass
from http.cookies import SimpleCookie
from urllib.parse import urlsplit

SERVICES: tuple[str, ...] = (
    "user-auth",
    "restaurant",
    "order",
    "inventory",
    "payment",
    "promotion",
    "media",
)

PROMETHEUS_JOBS: tuple[str, ...] = (
    "rabbitmq",
    "user-auth-service",
    "restaurant-service",
    "order-service",
    "inventory-service",
    "payment-service",
    "promotion-service",
    "media-service",
    "order-worker",
    "payment-worker",
    "inventory-worker",
    "promotion-worker",
)

# Key metrics that should have samples after demo flow
KEY_METRICS: tuple[str, ...] = (
    "http_requests_total",
    "orders_confirmed_total",
    "payments_succeeded_total",
    "stock_consumed_total",
    "voucher_consumed_total",
    "outbox_pending_total",
    "dedup_duplicates_total",
)


@dataclass(frozen=True, slots=True)
class HttpResult:
    """Normalized HTTP response returned by stdlib client helpers."""

    status: int
    body: str
    cookies: dict[str, str]


class SmokeSession:
    """Minimal cookie-preserving HTTP client built on http.client."""

    def __init__(self, base_url: str, timeout: float = 10.0) -> None:
        """Initialize client against an HTTP/HTTPS gateway URL."""
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.cookies: dict[str, str] = {}
        self._auth_header: str | None = None

    def set_basic_auth(self, username: str, password: str) -> None:
        """Set HTTP Basic Auth header for all requests."""
        token = base64.b64encode(f"{username}:{password}".encode()).decode()
        self._auth_header = f"Basic {token}"

    def request(
        self,
        method: str,
        path: str,
        payload: dict[str, str] | None = None,
    ) -> HttpResult:
        """Execute an HTTP request against base_url + path and store returned cookies."""
        parsed = urlsplit(f"{self.base_url}{path}")
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError(f"Unsupported base URL: {self.base_url}")

        conn: http.client.HTTPConnection
        if parsed.scheme == "https":
            conn = http.client.HTTPSConnection(parsed.netloc, timeout=self.timeout)
        else:
            conn = http.client.HTTPConnection(parsed.netloc, timeout=self.timeout)

        headers: dict[str, str] = {"Accept": "application/json"}
        if self._auth_header:
            headers["Authorization"] = self._auth_header
        if self.cookies:
            headers["Cookie"] = "; ".join(f"{k}={v}" for k, v in self.cookies.items())

        body_bytes: bytes | None = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            body_bytes = json.dumps(payload).encode("utf-8")

        target = parsed.path + (f"?{parsed.query}" if parsed.query else "")
        try:
            conn.request(method, target or "/", body=body_bytes, headers=headers)
            response = conn.getresponse()
            raw_body = response.read().decode("utf-8", errors="replace")
            updated_cookies: dict[str, str] = {}
            for header_value in response.headers.get_all("Set-Cookie", []):
                jar = SimpleCookie()
                jar.load(header_value)
                for key, morsel in jar.items():
                    self.cookies[key] = morsel.value
                    updated_cookies[key] = morsel.value
            return HttpResult(status=response.status, body=raw_body, cookies=updated_cookies)
        finally:
            conn.close()


def _emit(ok: bool, label: str, detail: str) -> bool:
    """Write a structured PASS/FAIL status line to stdout and return ok."""
    tag = "PASS" if ok else "FAIL"
    sys.stdout.write(f"[{tag}] {label}: {detail}\n")
    return ok


def _parse_json(body: str) -> dict[str, object] | list[object]:
    """Decode JSON body into a dictionary or list."""
    loaded: object = json.loads(body)
    if not isinstance(loaded, (dict, list)):
        raise ValueError("Expected JSON object or array payload")
    return loaded


def check_gateway_routes(gateway: SmokeSession) -> bool:
    """Verify gateway /health, 7 OpenAPI endpoints, and JSON 404 fallback."""
    passed = True
    try:
        health = gateway.request("GET", "/health")
        health_json = _parse_json(health.body)
        ok = health.status == 200 and health_json.get("status") == "healthy"
        passed = _emit(ok, "Gateway /health", f"HTTP {health.status}") and passed
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Gateway /health", str(exc)) and passed

    for service in SERVICES:
        path = f"/api/docs/{service}/openapi.json"
        try:
            res = gateway.request("GET", path)
            spec = _parse_json(res.body)
            ok = res.status == 200 and isinstance(spec.get("openapi"), str)
            passed = _emit(ok, f"OpenAPI {service}", f"HTTP {res.status}") and passed
        except (OSError, ValueError) as exc:
            passed = _emit(False, f"OpenAPI {service}", str(exc)) and passed

    try:
        legacy = gateway.request("GET", "/api/docs/user-auth/docs")
        legacy_json = _parse_json(legacy.body)
        err = legacy_json.get("error")
        code = err.get("code") if isinstance(err, dict) else None
        ok = legacy.status == 404 and code == "ROUTE_NOT_FOUND"
        passed = _emit(ok, "Legacy per-service docs removed", f"HTTP {legacy.status}") and passed
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Legacy per-service docs removed", str(exc)) and passed

    try:
        missing = gateway.request("GET", "/api/v1/__nonexistent__")
        missing_json = _parse_json(missing.body)
        err = missing_json.get("error")
        code = err.get("code") if isinstance(err, dict) else None
        ok = missing.status == 404 and code == "ROUTE_NOT_FOUND"
        passed = _emit(ok, "Unknown API JSON 404", f"HTTP {missing.status} code={code}") and passed
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Unknown API JSON 404", str(exc)) and passed

    return passed


def check_auth_lifecycle(gateway: SmokeSession) -> bool:
    """Verify UC-001 login cookie, verify, UC-003 update, UC-002 logout."""
    smoke_email = "customer@hotpot.vn"
    password = "DemoPass123!"
    passed = True

    try:
        login = gateway.request(
            "POST",
            "/api/v1/auth/login",
            {"email": smoke_email, "password": password},
        )
        has_cookies = "access_token" in gateway.cookies and "refresh_token" in gateway.cookies
        passed = (
            _emit(
                login.status == 200 and has_cookies,
                "UC-001 login cookie",
                f"HTTP {login.status} cookies={sorted(gateway.cookies.keys())}",
            )
            and passed
        )

        verify = gateway.request("GET", "/api/v1/auth/verify")
        claims = _parse_json(verify.body)
        ok_claims = (
            verify.status == 200
            and claims.get("role_name") == "CUSTOMER"
            and claims.get("permissions_bitmask") == 1
        )
        passed = _emit(ok_claims, "Auth /verify", f"HTTP {verify.status}") and passed

        me = gateway.request("GET", "/api/v1/users/me")
        me_json = _parse_json(me.body)
        passed = (
            _emit(
                me.status == 200 and me_json.get("email") == smoke_email,
                "UC-003 GET /users/me",
                f"HTTP {me.status}",
            )
            and passed
        )

        updated = gateway.request(
            "PUT",
            "/api/v1/users/me",
            {"full_name": "E2E Updated Customer"},
        )
        updated_json = _parse_json(updated.body)
        passed = (
            _emit(
                updated.status == 200 and updated_json.get("full_name") == "E2E Updated Customer",
                "UC-003 PUT /users/me",
                f"HTTP {updated.status}",
            )
            and passed
        )

        logout = gateway.request("POST", "/api/v1/auth/logout")
        passed = _emit(logout.status == 200, "UC-002 logout", f"HTTP {logout.status}") and passed

        after = gateway.request("GET", "/api/v1/auth/verify")
        passed = (
            _emit(after.status == 401, "Post-logout revoked", f"HTTP {after.status}") and passed
        )
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Auth lifecycle", str(exc)) and passed

    return passed


def _extract_up_jobs(payload: dict[str, object]) -> set[str]:
    """Collect job names whose active Prometheus target reports health == 'up'."""
    data = payload.get("data")
    active = data.get("activeTargets") if isinstance(data, dict) else None
    up_jobs: set[str] = set()
    if not isinstance(active, list):
        return up_jobs
    for target in active:
        if not isinstance(target, dict) or target.get("health") != "up":
            continue
        labels = target.get("labels")
        if isinstance(labels, dict):
            job = labels.get("job")
            if isinstance(job, str):
                up_jobs.add(job)
    return up_jobs


def _check_metric_samples(prom: SmokeSession) -> bool:
    """Verify that key metrics have samples in Prometheus."""
    passed = True
    for metric in KEY_METRICS:
        try:
            res = prom.request("GET", f"/api/v1/query?query={metric}")
            payload = _parse_json(res.body)
            data = payload.get("data", {})
            result = data.get("result", [])
            has_samples = len(result) > 0
            passed = _emit(
                has_samples,
                f"Metric sample: {metric}",
                f"{len(result)} series" if has_samples else "no samples",
            ) and passed
        except (OSError, ValueError) as exc:
            passed = _emit(False, f"Metric sample: {metric}", str(exc)) and passed
    return passed


def _check_grafana_provisioning(graf: SmokeSession) -> bool:
    """Verify Grafana datasource and dashboard provisioning."""
    passed = True
    # Check datasource
    try:
        res = graf.request("GET", "/api/datasources")
        datasources = _parse_json(res.body)
        if isinstance(datasources, list):
            prom_ds = next((ds for ds in datasources if ds.get("uid") == "Prometheus"), None)
            passed = _emit(
                prom_ds is not None,
                "Grafana datasource Prometheus",
                f"UID={prom_ds.get('uid')}" if prom_ds else "not found",
            ) and passed
        else:
            passed = _emit(False, "Grafana datasource Prometheus", "invalid response") and passed
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Grafana datasource Prometheus", str(exc)) and passed

    # Check dashboard
    try:
        res = graf.request("GET", "/api/dashboards/uid/soa-final-overview")
        dashboard = _parse_json(res.body)
        passed = _emit(
            res.status == 200 and dashboard.get("dashboard", {}).get("uid") == "soa-final-overview",
            "Grafana dashboard soa-final-overview",
            "found" if res.status == 200 else f"HTTP {res.status}",
        ) and passed
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Grafana dashboard soa-final-overview", str(exc)) and passed

    return passed


def check_monitoring(prometheus_url: str, grafana_url: str) -> bool:
    """Verify Prometheus targets across all 12 jobs, metric samples, and Grafana provisioning."""
    passed = True
    prom = SmokeSession(prometheus_url)
    try:
        res = prom.request("GET", "/api/v1/targets")
        up_jobs = _extract_up_jobs(_parse_json(res.body))
        missing_jobs = [job for job in PROMETHEUS_JOBS if job not in up_jobs]
        passed = (
            _emit(
                res.status == 200 and not missing_jobs,
                "Prometheus 12 targets",
                "all UP" if not missing_jobs else f"missing/down={missing_jobs}",
            )
            and passed
        )
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Prometheus 12 targets", str(exc)) and passed

    # Check metric samples
    passed = _check_metric_samples(prom) and passed

    graf = SmokeSession(grafana_url)
    graf_user = os.environ.get("GRAFANA_ADMIN_USER", "admin")
    graf_pass = os.environ.get("GRAFANA_ADMIN_PASSWORD", "change_me_grafana")
    graf.set_basic_auth(graf_user, graf_pass)
    try:
        res = graf.request("GET", "/api/health")
        payload = _parse_json(res.body)
        ok = res.status == 200 and payload.get("database") == "ok"
        passed = _emit(ok, "Grafana /api/health", f"HTTP {res.status}") and passed
    except (OSError, ValueError) as exc:
        passed = _emit(False, "Grafana /api/health", str(exc)) and passed

    # Check Grafana provisioning
    passed = _check_grafana_provisioning(graf) and passed

    return passed


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse CLI arguments for gateway and monitoring URLs."""
    parser = argparse.ArgumentParser(description="Verify SOA Final Compose stack E2E.")
    parser.add_argument("--base-url", default="http://localhost")
    parser.add_argument("--prometheus-url", default="http://localhost:9090")
    parser.add_argument("--grafana-url", default="http://localhost:3000")
    parser.add_argument("--skip-monitoring", action="store_true")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    """Run all E2E gateway, auth, and monitoring verification checks."""
    args = parse_args(argv)
    gateway = SmokeSession(args.base_url)
    ok_gw = check_gateway_routes(gateway)
    ok_auth = check_auth_lifecycle(gateway)
    all_passed = ok_gw and ok_auth
    if not args.skip_monitoring:
        ok_mon = check_monitoring(args.prometheus_url, args.grafana_url)
        all_passed = all_passed and ok_mon
    return 0 if all_passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
