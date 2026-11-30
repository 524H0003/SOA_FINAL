# Semantic Consistency Dimensions

This document defines the deep semantic checks for design document consistency.
These checks go beyond mechanical verification (ID uniqueness, references) to
validate that the *meaning* and *behavior* described in documents are aligned.

---

## A. Business Logic & Flows Consistency

### A1 Checks

1. **Use Case ↔ Sequence Diagram Alignment**
   - Each numbered Basic Flow step in a Use Case must have a corresponding
     message in the sequence diagram.
   - Alternative/Exception flows must be represented in the diagram or explicitly
     documented as "not modeled".
   - Message labels in sequence diagrams must match the action described in the
     Use Case step.

2. **State Machine ↔ Use Case Alignment**
   - All state transitions described in Use Cases must exist in the state diagram.
   - State names must be identical (case-sensitive) across documents.
   - Guard conditions on transitions must match the preconditions in the Use Case.

3. **Activity Diagram ↔ Use Case Alignment**
   - Activity flow steps must match the Use Case narrative.
   - Decision nodes must have all branches accounted for in the Use Case.
   - Fork/join patterns must preserve the Use Case's parallelism semantics.

4. **Cross-Service Flow Consistency**
   - When a Use Case spans multiple services, the orchestration/choreography
     must be consistent across service-specific docs and the architecture doc.
   - Event names and payloads must match between producer and consumer docs.

### A2 Evidence Sources

- `docs/usecase/*.md` — Use Case specifications
- `docs/diagrams/06-sequences/*.puml` — Sequence diagrams
- `docs/diagrams/05-activities/*.puml` — Activity diagrams
- `docs/diagrams/07-architecture/*.puml` — State machines

---

## B. Data & Entities Consistency

### B1 Checks

1. **Entity Definition Alignment**
   - Entity names must be identical across API specs, architecture docs, and
     database designs.
   - Primary key names and types must match.
   - Foreign key relationships must be consistent.

2. **Field Name & Type Consistency**
   - Field names in API request/response schemas must match database column names.
   - Data types must be compatible (e.g., `NUMERIC(12,2)` in DB ↔ `decimal` in API).
   - Field descriptions must be consistent.

3. **Enum Value Consistency**
   - Enum members must have identical names and values across all documents.
   - Enum ordering (if significant) must be documented consistently.

4. **Relationship Cardinality**
   - Cardinality notation (1:1, 1:N, N:M) must match between ER diagrams and
     text descriptions.
   - Relationship names must be consistent.

### B2 Evidence Sources

- `docs/INTEGRATION_SECURITY.md` — API contracts
- `docs/ARCHITECTURE.md` — System architecture
- `docs/diagrams/07-architecture/*.puml` — Component/entity diagrams
- `services/*/app/models/*.py` — Domain models (if available)

---

## C. Business Rules & Constraints Consistency

### C1 Checks

1. **Threshold & Limit Values**
   - Numeric thresholds (e.g., "max 10 items", "p95 < 500ms") must be identical
     across all documents.
   - Currency values must use consistent precision and rounding rules.

2. **Role & Permission Definitions**
   - Role names (e.g., `CUSTOMER`, `WAITER_CASHIER`) must be identical.
   - Permission bitmasks must be consistent across RBAC documentation.
   - Role assignments in Use Cases must match the RBAC matrix.

3. **Error Codes & Messages**
   - Error codes must be unique and consistently defined.
   - Error message text must be consistent across API docs and test plans.

4. **Business Invariants**
   - Invariants (e.g., "available = physical - reserved") must be documented
     identically in all relevant places.

### C2 Evidence Sources

- `docs/USE_CASE.md` — Use Case specifications with business rules
- `docs/INTEGRATION_SECURITY.md` — API error codes
- `docs/TEST_PLAN.md` — Test scenarios validating rules
- `services/*/app/security/*.py` — Security/permission code (if available)

---

## D. Terminology & Definitions Consistency

### D1 Checks

1. **Single Meaning Per Term**
   - Each business term must have one agreed meaning.
   - If a term appears with different meanings, flag as inconsistency.

2. **Name Synonyms Detection**
   - Detect when the same concept is called different names across documents.
   - Suggest glossary entry to reconcile.

3. **Abbreviation Expansion**
   - Abbreviations must be defined once and expanded consistently.
   - First use in each document should match the canonical expansion.

4. **Naming Conventions**
   - camelCase vs snake_case consistency for field names.
   - ID format consistency (e.g., `UC-001` vs `UC-1`).

### D2 Evidence Sources

- `docs/USE_CASE.md` — Glossary section
- `docs/ARCHITECTURE.md` — Component names
- `docs/INTEGRATION_SECURITY.md` — API endpoint names
- `docs/diagrams/*.puml` — Entity/class names

---

## E. Architecture & Integration Consistency

### E1 Checks

1. **Component Responsibilities**
   - Each component's responsibilities must be consistent across architecture
     docs and sequence diagrams.
   - No component should have contradictory responsibilities.

2. **Communication Patterns**
   - REST vs Event communication must be consistent.
   - Sync vs Async patterns must match between docs.
   - Protocol choices (HTTP/1.1, HTTP/2, gRPC) must be documented consistently.

3. **Integration Patterns**
   - Outbox pattern, Saga pattern, etc. must be consistently applied.
   - Dead letter queue handling must be documented consistently.

4. **Deployment Architecture**
   - Service boundaries must match between architecture and deployment docs.
   - Infrastructure requirements must be consistent.

### E2 Evidence Sources

- `docs/ARCHITECTURE.md` — System architecture
- `docs/diagrams/07-architecture/*.puml` — Component diagrams
- `docs/INTEGRATION_SECURITY.md` — Integration contracts
- `docs/DEPLOYMENT_MONITORING.md` — Deployment topology

---

## F. Cross-Document Traceability

### F1 Checks

1. **Requirement Traceability**
   - Each UC must trace to at least one FR.
   - Each FR must trace to at least one UC (or be marked as infrastructure).
   - Traceability links must be bidirectional and consistent.

2. **Test Traceability**
   - Each TC must map to exactly one FR.
   - Each FR must have at least one TC (or be marked as non-testable).

3. **Document References**
   - Cross-references must point to existing sections/figures.
   - Referenced documents must exist.

### F2 Evidence Sources

- `docs/USE_CASE.md` — Requirement tables
- `docs/TEST_PLAN.md` — Traceability matrix
- `docs/ARCHITECTURE.md` — Reference sections

---

## G. Severity Classification for Semantic Findings

| Severity | Definition | Examples |
|----------|-----------|----------|
| Critical | Direct contradiction in business logic, requirement, or architecture that changes system behavior. | Two docs state different refund policies; state diagram allows transition not in Use Case. |
| High | Data/API/contract mismatch that would break integration or implementation. | API field type ≠ DB column type; endpoint in sequence diagram not in API spec. |
| Medium | Terminology drift or workflow/diagram mismatch that risks misunderstanding. | Same entity named differently; state diagram missing a transition described in text. |
| Low | Numbering, reference, spelling, formatting issues with no behavioral impact. | Wrong section number; broken figure reference; typo in a label. |

---

## H. Semantic Audit Checklist

For each document pair or group that relates to the same topic:

- [ ] Verify all business rules are consistent
- [ ] Check entity definitions match
- [ ] Validate field names and types align
- [ ] Confirm state transitions are complete
- [ ] Ensure terminology is unified
- [ ] Verify traceability links are bidirectional
- [ ] Check that all flows are modeled consistently
- [ ] Validate error handling is consistent
