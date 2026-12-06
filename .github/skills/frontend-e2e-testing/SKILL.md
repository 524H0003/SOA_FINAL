---
name: frontend-e2e-testing
description: "Frontend E2E testing and test plan verification for SOA_FINAL. Use when: running browser-based E2E tests against the React frontend, verifying test cases from TEST_PLAN.md and TOTAL_BROWSER_E2E_TEST_PLAN.md, checking contract drift (HTTP 422) on write operations, validating RBAC 16-bit permissions across 6 roles, testing media upload + imgproxy rendering, verifying Prometheus/Grafana metrics after test flows, executing the 5-Point Write/Mutate Gate for all data mutations."
---

# Frontend E2E Testing Skill

This skill provides a comprehensive workflow for browser-based E2E testing of the SOA_FINAL React frontend against live backend microservices. It covers test plan verification, contract drift detection, RBAC validation, and observability verification.

## Prerequisites

- Docker Compose stack running (`docker-compose up -d` from `/workspaces/SOA_FINAL/services`)
- Frontend accessible at `http://localhost` (via nginx gateway)
- Backend API docs at `http://localhost/docs`
- Prometheus at `http://localhost:9090`
- Grafana at `http://localhost:3000`
- Test data seeded: `python scripts/seed_and_test_demo.py --skip-bootstrap-accounts`

## Test Accounts (Password: `DemoPass123!`)

| Role | Email | Bitmask | Key Permissions |
|------|-------|---------|-----------------|
| IT Admin | `admin@hotpot.vn` | 775 | Users, Branches, Tables, Catalog, Recipes/BOM, Inventory, Shelf-life, Promotions, Reports, Preview |
| Manager | `manager.q1@hotpot.vn` | 3177 | POS, Tables, KDS, Recipes/BOM, Inventory, Shelf-life (approve only), Promotions, Reports |
| Waiter/Cashier | `waiter.q1@hotpot.vn` | 73 | POS, Tables, KDS (view only) |
| Kitchen KDS | `kitchen.q1@hotpot.vn` | 17 | KDS (ready/serve/complete), Recipes (view), Shelf-life labels |
| Marketing | `marketing@hotpot.vn` | 129 | Promotions, Preview |
| Customer | `customer@hotpot.vn` | 1 | Public menu, Orders, Reviews, Service calls |

## Core Workflows

### 1. Contract Drift Detection (HTTP 422 Prevention)

**Goal**: Catch Pydantic `extra="forbid"` validation errors before demo.

**Steps**:
1. Open browser to `http://localhost/docs` → verify all 7 API specs load (200)
2. For each write endpoint in `services/frontend/src/services/api/*.ts` and `real-service/*.ts`:
   - Navigate to the corresponding UI page
   - Perform the write operation (Create/Update/Toggle/Delete/Upload)
   - Verify **5-Point Write/Mutate Gate**:
     1. API returns `2xx` (not 400/403/404/422/500)
     2. Success toast appears (no error toast)
     3. `F5` hard reload → data persists
     4. Zero JS console errors, zero unexpected 401/403 on Network tab
     5. Clean up test data after
3. Key endpoints to test: `upsertMenuItem`, `updateMenuBom`, `addIngredient`, `updateUserRbac`, `updateIngredientPrice`, shelf-life PUT/POST/DELETE, branches CRUD, media upload

### 2. Full E2E Test Suite Execution (T0–T10)

Follow `docs/TOTAL_BROWSER_E2E_TEST_PLAN.md` sections T0 through T10:

#### T0 — Infrastructure & OpenAPI
- [ ] 404 page loads cleanly
- [ ] `/docs` loads all 7 API specs (200)
- [ ] Command Palette (Ctrl+K) works
- [ ] Dark/Light mode persists after F5
- [ ] `/ops/dashboard` accessible

#### T1 — Auth, Session Persistence, Cross-Role Access Control
- [ ] Login/logout all 6 accounts → correct badge/role
- [ ] F5 on all routes → session persists (no redirect to /login)
- [ ] Branch switch (Q1 ↔ Q7) updates data correctly
- [ ] Unauthorized URL access → clean redirect, no spurious 403 calls

#### T2 — IT Admin Full Capabilities
- [ ] `/admin/users`: CRUD users, role/bitmask edit, lock/unlock, self-delete blocked
- [ ] `/ops/branches`: CRUD branches, toggle active
- [ ] `/ops/tables`: CRUD tables, rename areas, QR codes, cancel reservations
- [ ] `/ops/catalog`: CRUD menu items + image upload, toggle availability
- [ ] `/kitchen/recipes` & `/ops/bom`: Create/edit BOM → **no 422**, F5 persists
- [ ] `/ops/shelf-life`: Save rules, prep templates, label config, admin cancel labels
- [ ] `/ops/inventory` → Price tab: Update ingredient price → history logged, F5 persists
- [ ] `/?preview=1` accessible

#### T3 — Manager Full Capabilities
- [ ] Inventory: Low stock alerts, CRUD warehouses/ingredients, receive stock, **blocked from price edit**
- [ ] Suppliers/PO: CRUD suppliers, create PO, receive PO (stock increases), cancel PO
- [ ] Stocktake: Finalize → CLOSED, history logged
- [ ] Waste disposal: Valid disposal reduces stock, over-available blocked
- [ ] Shelf-life: Approve disposal → DISPOSED, stock deducted; **blocked from config**
- [ ] Reports: Revenue/Cost matrix, CSV export, Tip pool, Customer reviews
- [ ] Cross-role: Can access promotions, view kitchen

#### T4 — Waiter/Cashier POS & Payments
- [ ] Tables: Filter areas, open session, view QR
- [ ] POS Multi-round: Round 1 + Round 2 → reserved stock = sum of both BOMs
- [ ] Cancel order → holds released, `orders_cancelled_total` increments
- [ ] Voucher tests: Below min_order rejected, HOTPOT20, GIAM50K, VIPPRIVATE all work
- [ ] Payments: VietQR generates QR+ref, Cash + Tip → food_total & tip_amount separated
- [ ] Safe close: Blocked before KDS done (409), allowed after (200 CLOSED)
- [ ] Resolve service calls from T6

#### T5 — Kitchen KDS & Shelf-life Labels
- [ ] Menu shows "Nhân viên bếp", zero 403/500 on Network
- [ ] KDS: Auto-loads confirmed orders, 3-station filter works
- [ ] Toggle `is_ready` on lines, "Xong tất cả món" → SERVED, "Đã mang lên bàn" → COMPLETED
- [ ] Recipes view only (blocked from create/edit)
- [ ] Shelf-life: Open package (RAW_OPENED), Create prep batch (PREP_BATCH), Report disposal (PENDING_DISPOSAL)

#### T6 — Customer Self-Service
- [ ] `/` & `/menu` anonymous: Public vouchers only, VIPPRIVATE hidden
- [ ] QR token → resolves branch/table, persists in sessionStorage
- [ ] Cart → place order → appears on POS (T4)
- [ ] `/orders`: View rounds, evaluate voucher, pay single/session, service call, submit review

#### T7 — Marketing Campaigns
- [ ] Zero 403 on `/ops/promotions` and `/?preview=1`
- [ ] CRUD campaigns (PERCENT + FIXED_AMOUNT), toggle active → homepage updates instantly
- [ ] Delete used voucher → history protected; delete unused → 204
- [ ] Campaign report: Used/Issued/Remaining/Total discount correct, F5 persists

#### T8 — Media Service + imgproxy
- [ ] Upload valid PNG/JPG → 200/201, renders via imgproxy (200) immediately + after F5 + on `/menu`
- [ ] Invalid format (.txt/.exe) → clean 400/415/422, no UI crash

#### T9 — Security & Edge Cases
- [ ] Anonymous flows: Zero 401 on public pages
- [ ] Webhook fail-closed: POST `/payments/webhooks/sepay` without API key → 401
- [ ] Duplicate data (table code, voucher code, user email/phone) → 409 with Vietnamese message
- [ ] Negative/empty validation on all modals: client-side or clear server errors
- [ ] Soft delete/lock: Locked user can't login; table with session can't be deleted

#### T10 — Prometheus & Grafana Verification
- [ ] Prometheus targets: 12/12 UP (7 services + 4 workers + rabbitmq)
- [ ] Grafana dashboard (Last 15m/1h):
  - Panel 1: Service Health = 12/12 green
  - Panel 2: HTTP Request Rate reflects traffic
  - Panel 3: Error Rate = 0 unexpected 500/422
  - Panel 4: Latency p95 < 500ms all services
  - Panel 5: Order Funnel shows Confirmed + Cancelled
  - Panel 6: Payment States (Succeeded + Pending)
  - Panel 7: Stock Holds active + aging
  - Panel 8: Outbox backlog → 0, DLQ = 0, Dedup working
  - Panel 9: Stock Consumed/Reconciled + Voucher Consumed
  - Panel 10: API Traffic by route

### 3. Static Contract Audit (Pre-flight)

Before running browser tests, run a static check:

```bash
# From workspace root
cd /workspaces/SOA_FINAL

# Check frontend API adapters vs backend schemas
# Key files to cross-reference:
# - services/frontend/src/services/api/*.ts
# - services/frontend/src/services/real-service/*.ts
# - Backend: each service's app/schemas/*.py or Pydantic models
```

**Common drift patterns**:
- Field name mismatch (camelCase vs snake_case)
- Extra fields sent by frontend not in Pydantic model
- Required fields missing from frontend payload
- Enum value mismatch (e.g., station: "HOT_POT" vs "hot_pot")

### 4. Rebuild & Re-run Protocol

After fixing contract drift:
1. `docker-compose down`
2. `docker-compose up --build -d` (rebuilds changed services)
3. `python scripts/seed_and_test_demo.py --skip-bootstrap-accounts`
4. Re-run T0–T10

### 5. Teardown / Cleanup

After test completion:
- Delete all test accounts, branches, tables, menu items, ingredients, warehouses, suppliers, campaigns created during T2–T8
- Ensure all tables (B01–B05, VIP01) are CLOSED (paid + KDS done)
- Restore ingredient prices to demo baseline values

## Automation Helpers

### Run Smoke Verifier (Headless)

```bash
cd /workspaces/SOA_FINAL
python scripts/verify_e2e.py
```

Checks: 12 Prometheus targets UP, key metrics have samples, Grafana datasource/dashboard configured.

### Run Frontend Unit Tests

```bash
cd /workspaces/SOA_FINAL/services/frontend
pnpm test
```

Note: Unit tests use mocked APIs → **will not catch HTTP 422 contract drift**. Browser E2E required.

### Playwright Script Template

For automated browser testing, create a Playwright script:

```typescript
// e2e/test-plan.spec.ts
import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost';
const ACCOUNTS = {
  admin: { email: 'admin@hotpot.vn', password: 'DemoPass123!' },
  manager: { email: 'manager.q1@hotpot.vn', password: 'DemoPass123!' },
  waiter: { email: 'waiter.q1@hotpot.vn', password: 'DemoPass123!' },
  kitchen: { email: 'kitchen.q1@hotpot.vn', password: 'DemoPass123!' },
  marketing: { email: 'marketing@hotpot.vn', password: 'DemoPass123!' },
  customer: { email: 'customer@hotpot.vn', password: 'DemoPass123!' },
};

test.describe('T0-T10 E2E Suite', () => {
  // Implement each T0-T10 section as test cases
  // Use test.use({ storageState: ... }) for authenticated contexts
});
```

## Key Files Reference

| File | Purpose |
|------|---------|
| `docs/TEST_PLAN.md` | 48 test cases (TC-002–TC-049) traced to FR/UC |
| `docs/TOTAL_BROWSER_E2E_TEST_PLAN.md` | Browser E2E suite T0–T10 with 5-Point Gate |
| `scripts/verify_e2e.py` | Headless smoke verifier for CI |
| `scripts/seed_and_test_demo.py` | Idempotent test data seeding |
| `services/frontend/src/services/RealRestaurantService.ts` | Main frontend service orchestrator |
| `services/frontend/src/services/real-service/*.ts` | Domain service adapters |
| `services/frontend/src/services/api/*.ts` | API client layer |
| `services/frontend/vitest.config.ts` | Unit test config (jsdom, mocked) |

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| HTTP 422 on Save | Pydantic `extra="forbid"` + field mismatch | Compare frontend payload vs backend schema; align names |
| Session lost on F5 | Cookie not HttpOnly/Secure/SameSite | Check nginx proxy passes cookies; verify backend sets correct cookie flags |
| 403 on authorized role | Bitmask calculation error | Verify `role_bitmask & required_bit === required_bit` in frontend guard |
| imgproxy 404 | Media key not found / imgproxy not running | Check media-service UP; verify `image_key` stored correctly |
| Prometheus target DOWN | Service not healthy / wrong port | Check `docker-compose ps`; verify `/health` endpoint |
| Grafana panel "No data" | Metrics not emitted / wrong PromQL | Verify metric names match `KEY_METRICS` in verify_e2e.py |

## Success Criteria

✅ All T0–T10 checkboxes pass  
✅ Zero HTTP 422 on any write operation  
✅ All 6 roles tested with correct allow/deny boundaries  
✅ 12/12 Prometheus targets UP  
✅ All 10 Grafana panels show expected data  
✅ `verify_e2e.py` exits with code 0  
✅ Test data cleaned up, system restored to baseline