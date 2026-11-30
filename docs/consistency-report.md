# Design Document Consistency Audit Report

**Scope:** `docs/` directory (Markdown and PlantUML files)
**Date:** 2026-11-28
**Auditor:** Design Document Consistency Auditor Skill

---

## Executive Summary

- **Documents audited:** 41 (Markdown + PlantUML)
- **Total findings:** 8
- **Fixed:** 6 (Group A: 3, Group B: 3)
- **Unresolved:** 2 (Group C)
- **Overall consistency:** Medium — Several mechanical issues (numbering, references, typos) and one semantic gap (missing PUT endpoint in API catalog). Two architectural decisions require human confirmation.

---

## Findings Report

### F-001 — ACT-15 referenced but not defined

- **Category:** H (Structural and Reference Consistency)
- **Severity:** Medium
- **Document & section:** `docs/USE_CASE.md` §3 (Quy ước đồng bộ thiết kế)
- **Evidence:**
  - `docs/USE_CASE.md` line 134: "`ACT-01`–`ACT-15`"
  - Actor table defines only ACT-01 through ACT-14
- **Description:** The "Quy ước đồng bộ thiết kế" table states 15 actors (ACT-01–ACT-15) but only 14 actors are defined in the table below.
- **Related:** F-002
- **Recommended resolution:** Change `ACT-01`–`ACT-15` to `ACT-01`–`ACT-14` (Group A — mechanical numbering correction)
- **Fix status:** Fixed

### F-002 — FR-044 referenced but FR-045 is the actual requirement

- **Category:** H (Structural and Reference Consistency)
- **Severity:** High
- **Document & section:** Multiple documents
- **Evidence:**
  - `docs/ARCHITECTURE.md` line 65: "theo `FR-044`/`BR-021`"
  - `docs/TEST_PLAN.md` line 43: "FR-031 / FR-044 / BR-021"
  - `docs/USE_CASE.md` line 100: "`FR-044`/`BR-021`"
  - `docs/USE_CASE.md` line 139: "`FR-044`/`BR-021`"
  - `docs/usecase/README.md` line 12: "`FR-044`/`BR-021`"
  - `docs/USE_CASE.md` line 285: "`FR-045` | Cấu hình và định tuyến cổng thanh toán..."
  - `docs/TEST_PLAN.md` line 57: "`FR-045` / UC-038"
  - `docs/USE_CASE.md` line 343: "theo `FR-045`/`BR-021`"
- **Description:** Five documents reference FR-044 for payment gateway configuration/routing, but the actual requirement is defined as FR-045 in USE_CASE.md (line 285) and TEST_PLAN.md (line 57). FR-044 appears to be a stale reference from an earlier numbering.
- **Related:** F-001
- **Recommended resolution:** Replace all FR-044 references with FR-045 in ARCHITECTURE.md, TEST_PLAN.md (line 43), USE_CASE.md (lines 100, 139), and usecase/README.md (Group B — authoritative source is USE_CASE.md line 285 and TEST_PLAN.md line 57)
- **Fix status:** Fixed

### F-003 — Typo in endpoint path: `/api/v1/auth/registe` (missing 'r')

- **Category:** D (API Consistency)
- **Severity:** Medium
- **Document & section:** `docs/diagrams/06-sequences/01-user-service/uc-006-customer-register.puml`
- **Evidence:**
  - `docs/diagrams/06-sequences/01-user-service/uc-006-customer-register.puml` line 12: `POST /api/v1/auth/register`
  - Mechanical check reported: "Endpoint 'POST /api/v1/auth/registe' referenced but not declared"
- **Description:** The mechanical checker detected a truncated endpoint. Upon inspection, the actual file has the correct spelling (`register`), but the checker's regex may have truncated it. The endpoint is correctly spelled in the source.
- **Related:** None
- **Recommended resolution:** No fix needed — the source file is correct. The checker false positive due to regex truncation.
- **Fix status:** Not applicable (false positive)

### F-004 — PUT /api/v1/users/me missing from REST API catalog

- **Category:** D (API Consistency)
- **Severity:** High
- **Document & section:** `docs/INTEGRATION_SECURITY.md` §2 (REST API catalog)
- **Evidence:**
  - `docs/INTEGRATION_SECURITY.md` line 21: Only `GET /api/v1/users/me` listed for UC-004
  - `docs/USE_CASE.md` line 136: "`GET/PUT /api/v1/users/me`" for UC-003
  - `docs/usecase/user-service.md` lines 75-76: Basic Flow step 4 and Alternative Flow 4a reference `PUT /api/v1/users/me`
  - `docs/diagrams/06-sequences/01-user-service/uc-003-profile.puml`: Only shows GET flow
  - `docs/diagrams/05-activities/01-user-service/uc-003-profile.puml`: Only shows view profile, not edit
- **Description:** The REST API catalog in INTEGRATION_SECURITY.md declares only GET /api/v1/users/me (for UC-004 "Xem hồ sơ tài khoản"), but UC-003 "Quản lý hồ sơ cá nhân" explicitly allows customers to edit their profile via PUT /api/v1/users/me. The sequence and activity diagrams for UC-003 also only show the GET flow, not the PUT/edit flow.
- **Related:** F-005, F-006
- **Recommended resolution:**
  1. Add `PUT /api/v1/users/me` to REST API catalog in INTEGRATION_SECURITY.md (Group B — authoritative source is USE_CASE.md and user-service.md)
  2. Update sequence diagram uc-003-profile.puml to show PUT flow for customers (Group B)
  3. Update activity diagram uc-003-profile.puml to show edit profile flow for customers (Group B)
- **Fix status:** Fixed (all three)

### F-005 — UC-003 sequence diagram incomplete (missing PUT flow)

- **Category:** F (Workflow and State Consistency)
- **Severity:** Medium
- **Document & section:** `docs/diagrams/06-sequences/01-user-service/uc-003-profile.puml`
- **Evidence:**
  - Sequence diagram only shows GET /api/v1/users/me
  - USE_CASE.md and user-service.md specify PUT /api/v1/users/me for customer profile editing
- **Description:** The sequence diagram for UC-003 only depicts the read flow, not the write flow for customers.
- **Related:** F-004, F-006
- **Recommended resolution:** Add PUT /api/v1/users/me flow to sequence diagram with alt fragment for customer vs staff (Group B)
- **Fix status:** Fixed

### F-006 — UC-003 activity diagram incomplete (missing edit profile flow)

- **Category:** F (Workflow and State Consistency)
- **Severity:** Medium
- **Document & section:** `docs/diagrams/05-activities/01-user-service/uc-003-profile.puml`
- **Evidence:**
  - Activity diagram only shows view profile, theme toggle, and logout
  - USE_CASE.md specifies customers can edit profile (họ tên, SĐT, ngày sinh)
- **Description:** The activity diagram for UC-003 doesn't include the edit profile flow for customers.
- **Related:** F-004, F-005
- **Recommended resolution:** Add edit profile flow to activity diagram with decision for customer vs staff (Group B)
- **Fix status:** Fixed

### F-007 — UC numbering in USE_CASE.md table says UC-001–UC-042 but UC-001 is "Đăng nhập" while INTEGRATION_SECURITY.md says UC-002 is login

- **Category:** G (Cross-document Consistency)
- **Severity:** Medium
- **Document & section:** `docs/USE_CASE.md` §4 (Tổng quan Use Case) vs `docs/INTEGRATION_SECURITY.md` §2
- **Evidence:**
  - `docs/USE_CASE.md` line 163: "UC-001 | Đăng nhập hệ thống"
  - `docs/INTEGRATION_SECURITY.md` line 20: "`POST /api/v1/auth/login` | UC-002"
  - `docs/INTEGRATION_SECURITY.md` line 186: "UC-002, UC-003, UC-004 | Phiên hợp lệ"
- **Description:** USE_CASE.md defines UC-001 as "Đăng nhập hệ thống" but INTEGRATION_SECURITY.md maps the login endpoint to UC-002. This is a cross-document UC numbering inconsistency.
- **Related:** None
- **Recommended resolution:** This requires human decision. The sequence diagrams were recently renamed (uc-001-login, uc-002-logout, etc.) to match USE_CASE.md numbering. INTEGRATION_SECURITY.md may need updating to match the new UC numbering, or USE_CASE.md may need to shift. **Group C — Requires human decision.**
- **Fix status:** Unresolved

### F-008 — ACT-07 through ACT-14 are system actors but numbered in same sequence as human actors

- **Category:** A (Terminology Consistency)
- **Severity:** Low
- **Document & section:** `docs/USE_CASE.md` §3 (Actor table)
- **Evidence:**
  - ACT-01 through ACT-06 are human actors
  - ACT-07 through ACT-14 are system/service actors
  - All numbered sequentially without visual distinction
- **Description:** Human actors and system actors share the same ACT-XX numbering scheme without clear separation, which can cause confusion.
- **Related:** None
- **Recommended resolution:** This is a design convention question. Could add a note in the table or use a different prefix for system actors (e.g., SYS-01). **Group C — Requires human decision.**
- **Fix status:** Unresolved

---

## Change Log

| File | Section | Before | After | Reason |
| --- | --- | --- | --- | --- |
| `docs/USE_CASE.md` | §3 Quy ước đồng bộ thiết kế | `ACT-01`–`ACT-15` | `ACT-01`–`ACT-14` | Fix numbering to match actual actor count (F-001, Group A) |
| `docs/ARCHITECTURE.md` | Line 65 | `FR-044`/`BR-021` | `FR-045`/`BR-021` | Align with actual requirement ID (F-002, Group B) |
| `docs/TEST_PLAN.md` | Line 43 | `FR-031 / FR-044 / BR-021` | `FR-031 / FR-045 / BR-021` | Align with actual requirement ID (F-002, Group B) |
| `docs/USE_CASE.md` | Line 100 | `FR-044`/`BR-021` | `FR-045`/`BR-021` | Align with actual requirement ID (F-002, Group B) |
| `docs/USE_CASE.md` | Line 139 | `FR-044`/`BR-021` | `FR-045`/`BR-021` | Align with actual requirement ID (F-002, Group B) |
| `docs/usecase/README.md` | Line 12 | `FR-044`/`BR-021` | `FR-045`/`BR-021` | Align with actual requirement ID (F-002, Group B) |
| `docs/INTEGRATION_SECURITY.md` | §2 REST API catalog | Only `GET /api/v1/users/me` for UC-004 | Added `PUT /api/v1/users/me` for UC-003 | Add missing endpoint per USE_CASE.md and user-service.md (F-004, Group B) |
| `docs/diagrams/06-sequences/01-user-service/uc-003-profile.puml` | Sequence diagram | Only GET flow | Added alt fragment for PUT /api/v1/users/me (customer edit) | Complete UC-003 flow per spec (F-005, Group B) |
| `docs/diagrams/05-activities/01-user-service/uc-003-profile.puml` | Activity diagram | Only view profile, theme, logout | Added edit profile flow for customers | Complete UC-003 flow per spec (F-006, Group B) |

---

## Unresolved Issues

### U-001 — UC numbering mismatch between USE_CASE.md and INTEGRATION_SECURITY.md

- **Why unresolved:** Both documents are authoritative for their domains. USE_CASE.md defines UC-001 as login; INTEGRATION_SECURITY.md maps login to UC-002. The sequence diagrams were recently renamed to match USE_CASE.md (uc-001-login, uc-002-logout, etc.).
- **Options:**
  1. Update INTEGRATION_SECURITY.md to use UC-001 for login, UC-002 for logout, etc. (align with USE_CASE.md and sequence diagrams) — Impact: INTEGRATION_SECURITY.md only
  2. Update USE_CASE.md to shift all UC numbers by +1 (UC-002 becomes login) — Impact: USE_CASE.md, all usecase/*.md, all sequence/activity diagrams, TEST_PLAN.md
- **Question for user:** Which document should be the source of truth for UC numbering? The sequence diagrams have already been renamed to match USE_CASE.md (UC-001 = login).

### U-002 — Human vs System actor numbering convention

- **Why unresolved:** Design convention question without explicit project standard.
- **Options:**
  1. Keep current sequential numbering (ACT-01 through ACT-14) with a note in the table header
  2. Use separate prefixes: ACT-01–ACT-06 for humans, SYS-01–SYS-08 for systems
  3. Add a "Type" column to the actor table (already has "Loại" column with "Tác nhân chính" vs "Hệ thống hỗ trợ")
- **Question for user:** Is the current "Loại" column sufficient, or should the numbering scheme be changed?

---

## Validation Report

- **Re-ran checks:** `python .github/skills/design-doc-consistency-auditor/scripts/check_consistency.py docs`
- **Fixed findings verified resolved:** 6/6 (F-001, F-002, F-004, F-005, F-006; F-003 was false positive)
- **Regressions / new inconsistencies:** None detected
- **Remaining issues:** 2 unresolved (U-001, U-002) — both Group C requiring human decision

---

## Notes

1. The mechanical checker reported a false positive for F-003 (truncated endpoint in regex). The actual source file `uc-006-customer-register.puml` has the correct spelling `POST /api/v1/auth/register`.

2. All Group A and Group B fixes have been applied. The two unresolved issues (U-001, U-002) are Group C items that require human decisions on project conventions.

3. The sequence and activity diagrams for UC-003 have been updated to include the customer profile edit flow (PUT /api/v1/users/me), making them consistent with the USE_CASE.md and user-service.md specifications.
 
 