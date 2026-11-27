# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Project Overview

This is a Restaurant Management system built as a Microservices architecture (SOA) using FastAPI. The system consists of 7 independent microservices, each with its own database and responsibilities.

### Microservices

1. **user-auth-service** (Port: 8001) - Handles user authentication, authorization with Bitmask RBAC, and role management
2. **restaurant-service** (Port: 8002) - Manages restaurant information, menus, dishes, and categories
3. **order-service** (Port: 8003) - Handles order processing, order items, and order status
4. **inventory-service** (Port: 8004) - Manages inventory, recipes, suppliers, and stock levels
5. **payment-service** (Port: 8005) - Handles payments, invoices, and payment methods
6. **promotion-service** (Port: 8006) - Manages promotions, vouchers, and discount rules
7. **email-service** (Port: 8007) - Sends email notifications and reports

## Architecture Overview

### Core Principles

- **Database per Service**: Each service owns its own PostgreSQL database
- **API Gateway**: Frontend acts as a reverse proxy to API services
- **Bitmask RBAC**: Role-based access control using bit flags for permissions
- **Event-Driven Communication**: Services communicate via HTTP APIs and potentially message queues

### Cross-Service Patterns (read multiple files to discover)

**Shared App Factory** (`services/shared/app_factory.py`): All services use `create_app()` which injects lifespan (DB init), optional Prometheus metrics `/metrics`, request-ID middleware, standardized error handlers, CORS, and `/health`. Services pass their routers, `Base.metadata`, and a `get_engine()` callable (so tests can patch the engine).

**BaseEntity** (`services/shared/base_entity.py`): Every ORM model inherits `BaseEntity` mixin — provides `id` (UUIDv4 string PK), `created_at`/`updated_at` (UTC, auto). Do not redeclare these fields.

**Inter-Service HTTP Clients** (`services/shared/clients/`): All cross-service calls go through a `BaseClient` subclass (e.g., `UserAuthClient`). It wraps `httpx.AsyncClient`, adds `X-Service-Name` header, centralizes timeout/error handling, and converts upstream errors to contextual `HTTPException`. **Never call `httpx` directly in routers/services.**

**Generic CRUD Service** (`services/shared/crud.py`): `BaseCRUDService[Model, CreateSchema, UpdateSchema]` provides type-safe `get_by_id`, `get_all`, `create`, `update`, `update_fields`, `delete`. Services extend or compose it.

**Event Outbox Pattern** (`services/shared/outbox/`): Reliable event publishing via transactional outbox table. `EventOutbox` model + `OutboxPublisher` (enqueue in same DB transaction) + `DeduplicatingConsumer` (idempotent processing with `ProcessedEvent` tracking). Use for cross-service events that must not be lost.

**Frontend API Layer** (`services/frontend/src/services/real-service/`): Orval generates typed fetch clients from each service's OpenAPI spec. `RealRestaurantService` (and siblings) wrap the generated client with domain logic. `MockRestaurantService` provides test doubles. Switch via env/config — no manual fetch in components.

### Technology Stack

- **Backend**: Python 3.11, FastAPI, SQLAlchemy, Pydantic, Ruff, Mypy, Pytest
- **Frontend**: Vite React, TypeScript, pnpm, shadcn/ui
- **Containerization**: Docker, Docker Compose
- **Deployment**: Container-based deployment with health checks

## Development Environment Setup

#### Backend Services

Each service has its own development environment with isolated `MYPYPATH`:

```bash
# For user-auth-service as example
python3 -m venv .venvs/user-auth-service
source .venvs/user-auth-service/bin/activate
pip install -e services/shared -e services/test-utils -e 'services/user-auth-service[dev]'

# MYPYPATH must include the service, shared, and test-utils for cross-import resolution
export MYPYPATH="$PWD:$PWD/..:$PWD/../test-utils"
```

**Never** run `pip install -e services` or `pip install -e .` from the `services/` directory — `services/pyproject.toml` has no build metadata. Install each service's own `pyproject.toml` plus shared/test-utils as editable installs.

#### Frontend

```bash
cd services/frontend
pnpm install
pnpm run dev          # dev server with proxy to docker compose services
pnpm run build        # tsc -b && vite build
pnpm run lint         # eslint
pnpm run format       # prettier
pnpm run test         # vitest run
pnpm run generate:api # orval --config orval.config.ts (regenerates typed API clients)
```

## Common Commands

### Build and Run with Docker Compose

```bash
# Build and start all services
docker compose -f services/docker-compose.yml up --build -d

# View logs
docker compose -f services/docker-compose.yml logs -f

# Stop and remove containers (run before up after config changes)
docker compose -f services/docker-compose.yml down
```

### Access API Documentation

After running the services:
- User & Auth: http://localhost:8001/docs
- Restaurant: http://localhost:8002/docs
- Order: http://localhost:8003/docs
- Inventory: http://localhost:8004/docs
- Payment: http://localhost:8005/docs
- Promotion: http://localhost:8006/docs
- Email: http://localhost:8007/docs

### Run Tests for a Service

```bash
# For user-auth-service (run from service directory)
cd services/user-auth-service
unset PYTHONPATH
export MYPYPATH="$PWD:$PWD/..:$PWD/../test-utils"
mypy --config-file ../pyproject.toml app tests
ruff check --config ../pyproject.toml app tests
ruff format --check --config ../pyproject.toml app tests
pytest -c ../pyproject.toml --collect-only --no-cov -m unit tests
pytest -c ../pyproject.toml --collect-only --no-cov -m integration tests
pytest -c ../pyproject.toml tests --cov=app --cov-config=../pyproject.toml --cov-report=term-missing --cov-fail-under=80
```

### Shared & Test-Utils Tests

```bash
cd services
python3 -m venv .venvs/shared
source .venvs/shared/bin/activate
pip install -e './shared[dev]' -e './test-utils[dev]'
export MYPYPATH="$PWD:$PWD/test-utils"
mypy --config-file pyproject.toml shared test-utils/test_utils test-utils/tests
ruff check --config pyproject.toml shared test-utils
ruff format --check --config pyproject.toml shared test-utils
pytest -c pyproject.toml test-utils/tests --cov=test_utils --cov-config=pyproject.toml --cov-fail-under=80
```

### Frontend Tests

```bash
cd services/frontend
pnpm run lint
pnpm run build   # includes tsc type check
pnpm run test
```

## Code Structure and Organization

### Backend Services

Each service follows a consistent structure with **one class per file**:

```
services/<service-name>/
├── pyproject.toml      # Service-specific dependencies and config
├── Dockerfile          # Docker build configuration (shared Dockerfile at services/Dockerfile)
├── app/
│   ├── main.py         # Application entry point (uses shared create_app)
│   ├── schemas/        # Pydantic request/response models (one class per file)
│   ├── routers/        # FastAPI controllers (OOP routing via fastapi-controllers)
│   ├── models/         # SQLAlchemy models (one class per file, inherit BaseEntity)
│   ├── services/       # Business logic services (extend BaseCRUDService or custom)
│   ├── core/           # Application core utilities (config, database, security)
│   └── helpers/        # Helper functions (if any)
└── tests/
    ├── unit/           # Unit tests (marker: @pytest.mark.unit)
    └── integration/    # Integration tests (marker: @pytest.mark.integration)
```

**Key rules enforced by CI:**
- **Max 350 lines/file** (pylint `too-many-lines`)
- **All imports at top level** (Ruff `PLC0415`; only `init_db()` in `app/core/database.py` and `if __name__ == "__main__"` blocks exempt)
- **Forward references via `from __future__ import annotations` + `TYPE_CHECKING`** — never string annotations like `Mapped[list["Model"]]`
- **Mypy strict mode** — no `Any`, no broad ignores, explicit types everywhere
- **Both unit and integration test suites required** — missing marker suite = CI failure

### Shared Code

The `services/shared/` directory contains reusable components (each class in its own file):

- `base_entity.py` — `BaseEntity` mixin (UUID PK, UTC timestamps)
- `app_factory.py` — `create_app()` with standard middleware/lifespan
- `crud.py` — `BaseCRUDService` generic CRUD base
- `clients/` — `BaseClient` + service-specific clients (`UserAuthClient`, etc.)
- `database.py` — `init_db()`, engine/session utilities
- `security/bitmask.py` — RBAC bitmask constants, `ROLE_BITMASKS`, helpers
- `events/` — `BaseEvent`, `EventEnvelope` for outbox pattern
- `outbox/` — `EventOutbox`, `OutboxPublisher`, `DeduplicatingConsumer`, `ProcessedEvent`
- `middleware/` — `RequestIDMiddleware`, error envelope handlers
- `metrics/` — Prometheus registry + middleware
- `schemas.py` — Shared Pydantic schemas

### Frontend

```
services/frontend/
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── orval.config.ts         # API client generation config
├── src/
│   ├── components/         # shadcn/ui components (installed via pnpm dlx shadcn@latest add)
│   ├── hooks/              # Custom React hooks
│   ├── pages/              # File-based routes (vite-plugin-pages)
│   ├── services/           # API layer
│   │   ├── real-service/   # Orval-generated clients + domain wrappers (RealRestaurantService, etc.)
│   │   ├── MockRestaurantService.ts   # Test doubles
│   │   └── seedData.ts
│   ├── types/              # Shared TypeScript types
│   ├── utils/              # Utility functions
│   ├── context/            # React context providers
│   ├── main.tsx            # App entry
│   └── index.css           # Tailwind imports
├── public/
├── nginx.conf              # Reverse proxy to backend services
├── tsconfig.app.json
├── vite.config.ts
└── vitest.config.ts
```

**Frontend rules:**
- **pnpm only** (no npm/yarn)
- **shadcn/ui via CLI**: `pnpm dlx shadcn@latest add <component>` — don't hand-write components that exist in shadcn
- **Orval generates API clients** from backend OpenAPI specs — don't hand-write fetch calls
- **Vite Plugin Pages** for file-based routing (`src/pages/**/*.tsx`)

## Testing and Quality Assurance

### Testing Framework

- **Unit tests**: Test individual components in isolation (`@pytest.mark.unit`)
- **Integration tests**: Test service interactions, DB, external calls (`@pytest.mark.integration`)
- **Coverage**: Minimum 80% line and branch coverage **per service** (not combined)
- **Tools**: Pytest, Mypy, Ruff, coverage.py

### Quality Gates (per service, run in isolated env)

1. **Type checking**: `mypy --config-file ../pyproject.toml app tests` (strict)
2. **Code style**: `ruff check --config ../pyproject.toml app tests` + `ruff format --check`
3. **File length**: `pylint --rcfile=../pyproject.toml --ignore=.venv app tests` (max 350 lines)
4. **Test collection**: Both `unit` and `integration` markers must have tests
5. **Coverage**: `pytest ... --cov=app --cov-fail-under=80` (branch coverage)

**Frontend gates**: `pnpm run lint`, `pnpm run build` (includes `tsc -b`), `pnpm run test` — no coverage threshold.

## Deployment and Running the System

### Docker Deployment

The system is deployed using Docker Compose with health checks for database services.

### Environment Variables

All configuration is managed through environment variables:
- Database connections
- Service URLs
- Redis cache configuration
- Email service settings

## Bitmask RBAC Authorization

The system uses a bitmask-based RBAC system for authorization:

```python
USER_READ = 1 << 0  # 1
USER_WRITE = 1 << 1  # 2
ORDER_CREATE = 1 << 2  # 4
ORDER_PROCESS = 1 << 3  # 8
PAYMENT_MAN = 1 << 4  # 16
MENU_MANAGE = 1 << 5  # 32
INVENTORY_MAN = 1 << 6  # 64
PROMO_MANAGE = 1 << 7  # 128
```

Source of truth: `services/shared/security/bitmask.py`. Roles are composed bitmasks in `ROLE_BITMASKS` (CUSTOMER=0, CASHIER, MANAGER, MARKETING, ORDER_MANAGER, IT_ADMIN). Users reference a role via `users.role_name` FK to a `user_role` lookup table — the bitmask is not stored on `users`. Enforce in endpoints with `Depends(RequireBitmaskPermission(Permissions.USER_READ))`.

**Check permission**:
```python
if (user_bitmask & required_bit) == required_bit:
    # Permission granted
```

## Development Guidelines

1. **Follow the 14-field Use Case format** as specified in `CONSTRAINTS.md` section 6.3
2. **Use forward references** with `from __future__ import annotations` + `TYPE_CHECKING` — never string annotations (`"Model"`)
3. **Import at top level** (Ruff `PLC0415`); only `init_db()` in `app/core/database.py` and `if __name__ == "__main__":` blocks exempt
4. **Keep files under 350 lines** — split large files (pylint `too-many-lines`)
5. **Use Pydantic for data validation** in schemas; separate request/response schemas
6. **Implement `/health` endpoint** for each service (auto-added by `create_app`)
7. **Follow the ERD and domain models** for database design (diagrams in `docs/public/07-architecture/erd/`)
8. **Cross-service calls only via shared clients** — extend `BaseClient`, never use `httpx` directly in routers/services
9. **Event-driven communication** via outbox pattern (`services/shared/outbox/`) for reliability
10. **Configuration via `pydantic_settings.BaseSettings`** — never `os.environ` directly
11. **One class per file** — models, schemas, services, routers, helpers
12. **Docstrings required** (Google style) on all modules, classes, methods, functions (Ruff `D` rules)
13. **Frontend: generate API clients with Orval** — `pnpm run generate:api` after backend schema changes

## Additional Resources

- **Architecture diagrams**: Located in `docs/public/07-architecture/`
- **Use case documents**: Located in `docs/usecase/`
- **PlantUML sources**: Located in `docs/diagrams/`
- **Deployment documentation**: `docs/DEPLOYMENT_MONITORING.md`
- **Security documentation**: `docs/INTEGRATION_SECURITY.md`

Co-Authored-By: Claude Code <noreply@anthropic.com>