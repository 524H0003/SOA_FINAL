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

### Technology Stack

- **Backend**: Python 3.11, FastAPI, SQLAlchemy, Pydantic, Ruff, Mypy, Pytest
- **Frontend**: Vite React, TypeScript, pnpm, shadcn/ui
- **Containerization**: Docker, Docker Compose
- **Deployment**: Container-based deployment with health checks

## Development Environment Setup

### Backend Services

Each service has its own development environment:

```bash
# For user-auth-service as example
python3 -m venv .venvs/user-auth-service
source .venvs/user-auth-service/bin/activate
pip install -e services/shared -e services/test-utils -e 'services/user-auth-service[dev]'
```

### Frontend

```bash
cd services/frontend
pnpm install
```

## Common Commands

### Build and Run with Docker Compose

```bash
# Build and start all services
docker compose -f services/docker-compose.yml up --build -d

# View logs
docker compose -f services/docker-compose.yml logs -f

# Stop and remove containers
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
# For user-auth-service
cd services/user-auth-service
unset PYTHONPATH
export MYPYPATH="$PWD:$PWD/..:$PWD/../test-utils"
mypy --config-file ../pyproject.toml app tests
ruff check --config ../pyproject.toml app tests
ruff format --check --config ../pyproject.toml app tests
pytest -c ../pyproject.toml tests --cov=app --cov-config=../pyproject.toml --cov-fail-under=80
```

### Frontend Tests

```bash
cd services/frontend
pnpm test
```

## Code Structure and Organization

### Backend Services

Each service follows a consistent structure:

```
services/<service-name>/
├── pyproject.toml      # Service-specific dependencies and config
├── Dockerfile          # Docker build configuration
├── shared/             # Shared code (base entities, clients, etc.)
├── test-utils/         # Test utilities
└── app/
    ├── main.py         # Application entry point
    ├── schemas/        # Pydantic request/response models
    ├── routers/        # FastAPI controllers (OOP routing)
    ├── models/         # SQLAlchemy models
    ├── services/       # Business logic services
    ├── core/           # Application core utilities
    └── helpers/        # Helper functions
└── tests/
    ├── unit/           # Unit tests
    └── integration/    # Integration tests
```

### Shared Code

The `services/shared/` directory contains reusable components:

- `base_entity.py`: Base class for all database entities
- `clients/`: HTTP client implementations
- `database.py`: Database connection utilities
- `security/`: Security utilities and JWT handling
- `schemas.py`: Shared schema definitions

### Frontend

```
services/frontend/
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── src/
│   ├── components/
│   ├── hooks/
│   └── pages/
├── public/
├── node_modules/
├── tsconfig.app.json
├── vite.config.ts
└── vitest.config.ts
```

## Testing and Quality Assurance

### Testing Framework

- **Unit tests**: Test individual components in isolation
- **Integration tests**: Test service interactions
- **Coverage**: Minimum 80% line and branch coverage per service
- **Tools**: Pytest, Mypy, Ruff, coverage.py

### Quality Gates

1. **Type checking**: Strict mode with Mypy
2. **Code style**: Ruff linting and formatting
3. **Code coverage**: Minimum 80% coverage
4. **Tests**: Unit and integration tests must pass
5. **File size**: No file exceeds 350 lines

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
MENU_MANAGE = 1 << 2  # 4
ORDER_CREATE = 1 << 3  # 8
ORDER_PROCESS = 1 << 4  # 16
INVENTORY_MAN = 1 << 5  # 32
PAYMENT_MAN = 1 << 6  # 64
PROMO_MANAGE = 1 << 7  # 128
```

**Check permission**:
```python
if (user_bitmask & required_bit) == required_bit:
    # Permission granted
```

## Development Guidelines

1. **Follow the 14-field Use Case format** as specified in `CONSTRAINTS.md`
2. **Use forward references** with `from __future__ import annotations`
3. **Avoid string annotations** for SQLAlchemy relationships
4. **Import at top level** (no imports inside functions/classes)
5. **Keep files under 350 lines** - split large files as needed
6. **Use Pydantic for data validation** in schemas
7. **Implement health check endpoints** for each service
8. **Follow the ERD and domain models** for database design

## Additional Resources

- **Architecture diagrams**: Located in `docs/public/07-architecture/`
- **Use case documents**: Located in `docs/usecase/`
- **PlantUML sources**: Located in `docs/diagrams/`
- **Deployment documentation**: `docs/DEPLOYMENT_MONITORING.md`
- **Security documentation**: `docs/INTEGRATION_SECURITY.md`

Co-Authored-By: Claude Code <noreply@anthropic.com>