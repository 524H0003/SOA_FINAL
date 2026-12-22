# Consistency Dimensions

Check every dimension for every audit. Each item lists concrete checks and example contradictions. Record findings with evidence (file + section/line).

## A. Terminology Consistency

- System / module / component names used consistently (no two names for one thing, no one name for two things).
- Entity, attribute, and field names match across documents.
- API / endpoint / method names match across specs and diagrams.
- Business terms used with a single agreed meaning.
- Abbreviations defined once and expanded consistently.
- Naming conventions (camelCase vs snake_case, casing of IDs) consistent within the doc set.

Example: Use Case calls it `Warehouse`, architecture diagram calls it `Kho`, DB design calls it `warehouse` — flag if no glossary reconciles them.

## B. Functional Consistency

- Functional requirements stated once and not contradicted elsewhere.
- Business rules consistent (same threshold, currency, permission, timeout everywhere).
- Preconditions and postconditions align with the described flow.
- Inputs/outputs match between spec and API.
- Validation rules consistent.
- Error handling described consistently.
- Business workflows match across narrative, activity, and sequence diagrams.

Example: BR says "max 10 items per order" but the Use Case Basic Flow says "up to 20 items".

## C. Data Consistency

- Entity definitions identical across documents.
- Attribute names and data types match (e.g. `price` decimal vs integer).
- Primary keys and foreign keys consistent.
- Nullability / required constraints match.
- Enum values identical (same members, same spelling).
- Relationships (cardinality) match between text and diagrams.
- Data lifecycle (states, soft delete) consistent.

Example: API response shows `total` as integer while DB design defines `total NUMERIC(12,2)`.

## D. API Consistency

- Endpoints and HTTP methods match between API spec, Use Cases, and sequence diagrams.
- Request/response schemas match field names and types.
- Field names and data types match the DB design.
- Authentication/authorization requirements consistent (cookie, RBAC role names).
- Error codes consistent and reused with the same meaning.
- API contracts (status codes, pagination) consistent.

Example: Sequence diagram shows `POST /orders/{id}/pay` but API spec defines `PUT /payments`.

## E. Architecture Consistency

- System components identical across architecture doc and diagrams.
- Component responsibilities not contradictory.
- Communication protocols consistent (REST vs event, sync vs async).
- Dependencies match the component diagram.
- Integration patterns consistent.
- Deployment architecture matches deployment diagram and runbook.

Example: Architecture says order→payment is synchronous REST, but the sequence diagram shows an async event.

## F. Workflow and State Consistency

- Business process flows match across Use Case, activity, and sequence diagrams.
- State transitions match the state diagram (no transition in text missing from diagram or vice versa).
- Sequence diagrams match the numbered Basic Flow steps.
- Activity diagrams match alternative/exception flows.
- Exception and alternative flows reference valid step numbers.

Example: State diagram allows `Confirmed → Cancelled` but the Use Case only permits cancellation from `Pending`.

## G. Cross-document Consistency

- Related information across documents agrees.
- No unexplained difference between documents describing the same thing.
- A change in one document is reflected in all dependents.

## H. Structural and Reference Consistency

- Section numbering sequential and correct.
- Cross-references point to existing sections.
- Figure and table references resolve.
- Internal links valid (file exists, anchor exists).
- Requirement IDs unique and sequential within their family (UC/FR/BR/ACT/NFR/AC/TC…).
- Document references point to existing files/versions.

Example: A Use Case references "see AF-3a.1" but no such step exists; or two Use Cases share `UC-015`.

## Severity Guidance (detail in reporting.md)

- **Critical**: direct contradiction in a business rule, requirement, or architecture decision that changes system behavior.
- **High**: data/API/contract mismatch that would break integration or implementation.
- **Medium**: terminology drift or workflow/diagram mismatch that risks misunderstanding.
- **Low**: numbering, reference, spelling, formatting issues with no behavioral impact.