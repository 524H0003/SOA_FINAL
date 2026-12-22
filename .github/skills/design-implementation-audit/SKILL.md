---
name: design-implementation-audit
description: 'Comprehensive audit: cross-check design documents (API specs, DB schemas, UI mockups, sequence diagrams) against actual implementation (code, config, migrations). Reports gaps, drift, contradictions, and missing coverage. Use for pre-release verification, refactoring validation, or design handoff review.'
disable-model-invocation: true
argument-hint: '[optional] feature/service name or design doc path to scope the audit (e.g., "order-service", "docs/usecase/payment-service.md")'
---
# Design vs Implementation Audit Prompt

## Objective
Perform a **comprehensive, systematic cross-check** between approved design documents and the current codebase implementation. Identify every discrepancy: missing implementation, drift, contradictions, and scope gaps.

## Input Parameters
- **Scope** (optional): Feature name, service name, or path to specific design document(s). If omitted, audit all services in `services/`.
- **Design Roots** (implicit):
  - Use Case specs: `docs/usecase/*.md`
  - Sequence diagrams: `docs/diagrams/06-sequences/*.puml`
  - Activity diagrams: `docs/diagrams/05-activities/*.puml`
  - Architecture: `docs/ARCHITECTURE.md`, `docs/INTEGRATION_SECURITY.md`
  - API contracts: OpenAPI specs if present, or inferred from Use Case + Sequence
  - DB schemas: SQL migrations in `services/*/migrations/` or SQLAlchemy models in `services/*/app/models/`
  - UI specs: Figma links in Use Case docs, or component specs in `services/frontend/src/`

## Audit Procedure

### Phase 1: Inventory Design Requirements
For each design document in scope, extract a **requirement checklist**:
- [ ] API endpoints (path, method, params, request/response schemas, status codes, auth)
- [ ] Database tables/columns (names, types, constraints, indexes, FKs, enums)
- [ ] Events/messages (topic, payload schema, ordering guarantees, retry policy)
- [ ] Business rules (validation, calculations, state transitions, permissions)
- [ ] UI screens/components (routes, state, props, data fetching, error/empty/loading states)
- [ ] Non-functional: rate limits, timeouts, pagination defaults, caching headers
- [ ] Error codes & messages (exact codes, HTTP status, user-facing text)

### Phase 2: Inventory Implementation
Scan the codebase for actual artifacts:
- **Backend (Python/FastAPI)**: `services/*/app/` — routes, schemas (Pydantic), models (SQLAlchemy), services, events
- **Frontend (React/TypeScript)**: `services/frontend/src/` — pages, components, hooks, API client (Orval-generated), types
- **Database**: Alembic migrations, SQLAlchemy models, seed scripts
- **Config**: `docker-compose.yml`, `.env.example`, nginx.conf, Vite config
- **Tests**: Unit/integration tests as executable specifications

### Phase 3: Cross-Reference & Diff
For each requirement from Phase 1, verify existence & fidelity in Phase 2:

| Design Element | Implemented? | Fidelity | Location | Notes |
|----------------|--------------|----------|----------|-------|
| `POST /api/orders` | ✅ / ❌ / ⚠️ | 100% / 90% / 50% | `services/order-service/app/api/orders.py:42` | Missing `idempotency-key` header |
| `orders.status` enum | ✅ | 100% | `services/order-service/app/models/order.py:18` | Matches `OrderStatus` enum |
| `OrderCreated` event | ❌ | — | — | Design requires; not emitted |

**Fidelity Levels:**
- **100%**: Exact match (names, types, constraints, behavior)
- **90-99%**: Minor drift (e.g., optional field added, default value differs)
- **50-89%**: Significant gap (missing fields, wrong type, partial logic)
- **<50%**: Stub only / placeholder
- **0%**: Not implemented

### Phase 4: Contradiction Detection
Flag any **direct conflicts** between design docs, or between design and code:
- DB schema ≠ API contract (e.g., column `price` vs `amount`)
- Sequence diagram shows sync call; code implements async event
- Use Case says "admin only"; code has no auth guard
- Two Use Cases define different enums for same concept

### Phase 5: Coverage Report
Produce a structured report:

```markdown
# Design-Implementation Audit Report
**Scope:** [feature/service or "Full System"]
**Date:** 2026-11-26
**Auditor:** [agent/model]

## Summary
- Total design requirements: X
- Fully implemented (100%): Y
- Partial (50-99%): Z
- Missing (0%): W
- Contradictions found: C

## By Category
### API Endpoints
| Endpoint | Spec Source | Status | Fidelity | Gap Details |
|----------|-------------|--------|----------|-------------|

### Database Schema
| Table/Column | Spec Source | Status | Fidelity | Gap Details |
|--------------|-------------|--------|----------|-------------|

### Events/Messaging
| Event | Spec Source | Status | Fidelity | Gap Details |
|-------|-------------|--------|----------|-------------|

### Business Rules
| Rule | Spec Source | Status | Fidelity | Gap Details |
|------|-------------|--------|----------|-------------|

### UI Components
| Component/Screen | Spec Source | Status | Fidelity | Gap Details |
|------------------|-------------|--------|----------|-------------|

## Contradictions (Blocking)
| # | Design A | Design B / Code | Conflict Description | Recommended Resolution |
|---|----------|-----------------|----------------------|------------------------|

## Recommendations
- **Must Fix Before Release:** [critical gaps/contradictions]
- **Should Fix:** [significant drift, tech debt]
- **Nice to Have:** [minor drift, enhancements]
- **Design Updates Needed:** [where code correctly implements a better approach]
```

## Execution Rules (Strict)
1. **No Assumptions**: If a design element is ambiguous, mark as "Ambiguous — Needs Clarification" — do not guess.
2. **Traceability**: Every finding must cite the exact design source (file:line) and code location (file:line).
3. **No Scope Creep**: Do not audit outside the specified scope unless explicitly asked.
4. **Stop on Blockers**: If a contradiction prevents further audit (e.g., two specs define different DB schemas), report it and ask for resolution before continuing.

## Output
Return the full audit report as Markdown. Save to `reports/design-audit-<scope>-<timestamp>.md` if requested.

## Example Invocations
```
/design-implementation-audit "order-service"
/design-implementation-audit "docs/usecase/payment-service.md"
/design-implementation-audit "full" --save-report
```