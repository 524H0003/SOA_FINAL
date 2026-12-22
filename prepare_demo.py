#!/usr/bin/env python3
"""Master demo preparation script for SOA_FINAL.

Prepares everything needed to demo the Restaurant Management Microservices
system in one command:
  1. Verifies Docker & Docker Compose are available and running.
  2. Builds and starts the full Docker Compose stack (7 APIs, 4 RabbitMQ
     workers, 6 PostgreSQL DBs, RabbitMQ, MinIO, Imgproxy, Frontend/Gateway,
     Prometheus, Grafana).
  3. Waits for all containers and gateway endpoints to report healthy.
  4. Idempotently seeds all 6 RBAC demo accounts, branches, tables, menu/BOM,
     warehouses, stock, shelf-life rules, suppliers, vouchers, and reviews.
  5. Runs the E2E smoke verification (gateway, auth, Prometheus, Grafana).
  6. Prints all demo URLs and credentials ready for presentation.
"""

from __future__ import annotations

import argparse
import http.client
import json
import shutil
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from urllib.parse import urlsplit

ROOT_DIR = Path(__file__).resolve().parent
COMPOSE_FILE = ROOT_DIR / "services" / "docker-compose.yml"
SEED_SCRIPT = ROOT_DIR / "scripts" / "seed_and_test_demo.py"
VERIFY_SCRIPT = ROOT_DIR / "scripts" / "verify_e2e.py"

REQUIRED_SERVICES: tuple[str, ...] = (
    "frontend",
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
    "rabbitmq",
)

DEMO_ACCOUNTS: tuple[tuple[str, str, str], ...] = (
    ("IT_ADMIN", "admin@hotpot.vn", "/admin/users"),
    ("MANAGER (Q1)", "manager.q1@hotpot.vn", "/ops/inventory"),
    ("WAITER_CASHIER (Q1)", "waiter.q1@hotpot.vn", "/ops/pos"),
    ("KITCHEN_KDS (Q1)", "kitchen.q1@hotpot.vn", "/kitchen"),
    ("MARKETING", "marketing@hotpot.vn", "/ops/promotions"),
    ("CUSTOMER", "customer@hotpot.vn", "/menu"),
)


def _step(index: int, total: int, message: str) -> None:
    """Print a formatted stage header."""
    sys.stdout.write(f"\n[{index}/{total}] {message}\n")
    sys.stdout.flush()


def _run(cmd: list[str], *, capture: bool = False) -> subprocess.CompletedProcess[str]:
    """Execute a subprocess command in ROOT_DIR and return the result."""
    return subprocess.run(
        cmd,
        cwd=str(ROOT_DIR),
        text=True,
        capture_output=capture,
        check=False,
    )


def _check_docker() -> None:
    """Ensure Docker CLI, Compose v2, and Docker daemon are reachable."""
    if shutil.which("docker") is None:
        raise RuntimeError(
            "Docker CLI not found in PATH. Please install Docker Desktop / Docker Engine."
        )
    info = _run(["docker", "info"], capture=True)
    if info.returncode != 0:
        raise RuntimeError(
            "Docker daemon is not running. Start Docker Desktop / Docker Engine and retry."
        )
    compose_ver = _run(["docker", "compose", "version"], capture=True)
    if compose_ver.returncode != 0:
        raise RuntimeError("Docker Compose v2 (`docker compose`) is not available.")
    if not COMPOSE_FILE.is_file():
        raise RuntimeError(f"Missing compose file: {COMPOSE_FILE}")
    sys.stdout.write(f"  OK: {compose_ver.stdout.strip()}\n")


def _compose_cmd(*extra: str) -> list[str]:
    """Build a docker compose command targeting services/docker-compose.yml."""
    return ["docker", "compose", "-f", str(COMPOSE_FILE), *extra]


def _start_stack(*, fresh: bool, no_build: bool) -> None:
    """Bring up the full Docker Compose stack (optionally wiping volumes first)."""
    if fresh:
        sys.stdout.write("  Resetting existing containers and database volumes (--fresh)...\n")
        down = _run(_compose_cmd("down", "-v", "--remove-orphans"))
        if down.returncode != 0:
            raise RuntimeError("`docker compose down -v` failed.")

    up_args = ["up", "-d"]
    if not no_build:
        up_args.append("--build")
    up = _run(_compose_cmd(*up_args))
    if up.returncode != 0:
        raise RuntimeError("`docker compose up` failed. Check logs above.")


def _http_ok(url: str, timeout: float = 5.0) -> bool:
    """Return True if an HTTP GET returns status 200."""
    parsed = urlsplit(url)
    conn = (
        http.client.HTTPSConnection(parsed.netloc, timeout=timeout)
        if parsed.scheme == "https"
        else http.client.HTTPConnection(parsed.netloc, timeout=timeout)
    )
    try:
        path = parsed.path or "/"
        if parsed.query:
            path = f"{path}?{parsed.query}"
        conn.request("GET", path)
        resp = conn.getresponse()
        resp.read()
        return resp.status == 200
    except OSError:
        return False
    finally:
        conn.close()


def _wait_for_healthy(base_url: str, timeout_seconds: int) -> None:
    """Poll docker compose ps and gateway until all required services are healthy."""
    deadline = time.monotonic() + timeout_seconds
    last_pending: list[str] = []

    while time.monotonic() < deadline:
        ps = _run(_compose_cmd("ps", "--format", "json"), capture=True)
        service_states: dict[str, str] = {}
        if ps.returncode == 0:
            for line in ps.stdout.splitlines():
                line = line.strip()
                if not line:
                    continue
                try:
                    row = json.loads(line)
                except json.JSONDecodeError:
                    continue
                svc = str(row.get("Service", ""))
                health = str(row.get("Health", "")).lower()
                state = str(row.get("State", "")).lower()
                service_states[svc] = health or state

        pending = [
            svc for svc in REQUIRED_SERVICES if service_states.get(svc) not in {"healthy", "running"}
        ]
        gateway_ready = _http_ok(f"{base_url.rstrip('/')}/api/docs/user-auth/openapi.json")
        if not pending and gateway_ready:
            sys.stdout.write("  OK: All 7 APIs, 4 RabbitMQ workers, RabbitMQ, and Gateway are healthy.\n")
            return

        if pending != last_pending:
            label = ", ".join(pending) if pending else "waiting for gateway OpenAPI..."
            sys.stdout.write(f"  Waiting for: {label}\n")
            sys.stdout.flush()
            last_pending = pending
        time.sleep(3)

    raise RuntimeError(
        f"Timed out after {timeout_seconds}s waiting for services to become healthy. "
        f"Still pending: {', '.join(last_pending) or 'gateway'}"
    )


def _seed_demo(base_url: str, password: str, *, skip_tests: bool) -> None:
    """Run the idempotent demo seeder script."""
    if not SEED_SCRIPT.is_file():
        raise RuntimeError(f"Missing seed script: {SEED_SCRIPT}")
    cmd = [
        sys.executable,
        str(SEED_SCRIPT),
        "--base-url",
        base_url,
        "--password",
        password,
        "--compose-file",
        str(COMPOSE_FILE),
    ]
    if skip_tests:
        cmd.extend(["--skip-tests", "--skip-order-flow"])
    res = _run(cmd)
    if res.returncode != 0:
        raise RuntimeError("Demo seeding failed. See output above.")


def _verify_stack(base_url: str) -> None:
    """Run the zero-dependency E2E smoke verifier against gateway, Prometheus, and Grafana."""
    if not VERIFY_SCRIPT.is_file():
        sys.stdout.write("  Skipping verify_e2e.py (script not found).\n")
        return
    cmd = [sys.executable, str(VERIFY_SCRIPT), "--base-url", base_url]
    res = _run(cmd)
    if res.returncode != 0:
        sys.stdout.write(
            "  Waiting 15s for Prometheus scrape cycle to pick up newly seeded metrics, then retrying...\n"
        )
        sys.stdout.flush()
        time.sleep(15)
        res = _run(cmd)
    if res.returncode != 0:
        raise RuntimeError("E2E smoke verification reported failures. See output above.")


def _print_summary(base_url: str, password: str) -> None:
    """Print ready-to-demo URLs, credentials, and operational commands."""
    base = base_url.rstrip("/")
    sys.stdout.write("\n" + "=" * 72 + "\n")
    sys.stdout.write("  SOA_FINAL DEMO ENVIRONMENT READY\n")
    sys.stdout.write("=" * 72 + "\n")
    sys.stdout.write("\nURLs:\n")
    sys.stdout.write(f"  - Web App & Gateway : {base}/\n")
    sys.stdout.write(f"  - Staff Login       : {base}/login\n")
    sys.stdout.write(f"  - Unified Swagger   : {base}/docs\n")
    sys.stdout.write("  - Grafana Dashboard : http://localhost:3000  (admin / change_me_grafana)\n")
    sys.stdout.write("  - Prometheus        : http://localhost:9090\n")
    sys.stdout.write("  - RabbitMQ Console  : http://localhost:15672\n")
    sys.stdout.write("  - MinIO Console     : http://localhost:9001\n")

    sys.stdout.write(f"\nDemo Accounts (Password: {password}):\n")
    for role, email, landing in DEMO_ACCOUNTS:
        sys.stdout.write(f"  - {role:<20} {email:<24} -> {base}{landing}\n")

    sys.stdout.write("\nUseful Commands:\n")
    sys.stdout.write("  - View logs  : docker compose -f services/docker-compose.yml logs -f\n")
    sys.stdout.write("  - Stop stack : docker compose -f services/docker-compose.yml down\n")
    sys.stdout.write("  - Fresh demo : python prepare_demo.py --fresh\n")
    sys.stdout.write("=" * 72 + "\n")


def main(argv: list[str] | None = None) -> int:
    """Parse CLI flags and run the full master demo preparation workflow."""
    parser = argparse.ArgumentParser(
        description="Master script to build, start, seed, and verify the SOA_FINAL demo stack."
    )
    parser.add_argument(
        "--base-url",
        default="http://localhost",
        help="Gateway base URL (default: http://localhost)",
    )
    parser.add_argument(
        "--password",
        default="DemoPass123!",
        help="Password for all seeded demo accounts (default: DemoPass123!)",
    )
    parser.add_argument(
        "--fresh",
        action="store_true",
        help="Run `docker compose down -v` first to start from clean databases.",
    )
    parser.add_argument(
        "--no-build",
        action="store_true",
        help="Skip rebuilding Docker images (faster startup when images are already built).",
    )
    parser.add_argument(
        "--skip-tests",
        action="store_true",
        help="Seed demo data only (skip the live functional test flow in seed_and_test_demo.py).",
    )
    parser.add_argument(
        "--skip-verify",
        action="store_true",
        help="Skip running scripts/verify_e2e.py after seeding.",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=180,
        help="Max seconds to wait for services to become healthy (default: 180).",
    )
    parser.add_argument(
        "--open",
        dest="open_browser",
        action="store_true",
        help="Open the application URL in the default browser once ready.",
    )
    args = parser.parse_args(argv)

    total_steps = 4 if args.skip_verify else 5
    try:
        _step(1, total_steps, "Checking Docker & Docker Compose prerequisites...")
        _check_docker()

        _step(2, total_steps, "Starting full Docker Compose stack (APIs, 4 workers, DBs, monitoring)...")
        _start_stack(fresh=args.fresh, no_build=args.no_build)

        _step(3, total_steps, "Waiting for all services, workers, and gateway to become healthy...")
        _wait_for_healthy(args.base_url, args.timeout)

        _step(4, total_steps, "Seeding demo accounts, catalog, inventory, BOM, shelf-life, and vouchers...")
        _seed_demo(args.base_url, args.password, skip_tests=args.skip_tests)

        if not args.skip_verify:
            _step(5, total_steps, "Running E2E smoke verification (gateway, auth, Prometheus, Grafana)...")
            _verify_stack(args.base_url)

        _print_summary(args.base_url, args.password)
        if args.open_browser:
            webbrowser.open(args.base_url)
        return 0
    except RuntimeError as exc:
        sys.stderr.write(f"\n[ERROR] {exc}\n")
        return 1
    except KeyboardInterrupt:
        sys.stderr.write("\nInterrupted by user.\n")
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
