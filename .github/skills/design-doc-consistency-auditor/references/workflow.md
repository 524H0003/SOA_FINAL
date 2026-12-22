# Workflow — Step-by-Step Checklists

Detailed checklists and decision points for the seven-step procedure in `SKILL.md`.

## Step 1 — Discover

Goal: know exactly what you are auditing and what is authoritative.

- [ ] Define scope: single file, a folder, or the whole doc set. Confirm with the user if ambiguous.
- [ ] List every file in scope. Record path, format (Markdown/text/JSON/YAML/PlantUML), and apparent document type.
- [ ] Identify document type and version for each file (SRS, SDD, HLD, LLD, architecture, DB design, API spec, business rules, Use Case, diagram).
- [ ] Identify candidate source-of-truth documents (approved/authoritative/versioned). See [source-of-truth.md](./source-of-truth.md).
- [ ] Map dependencies: which documents reference or constrain which (e.g. API spec ↔ DB design, Use Case ↔ state diagram).
- [ ] Run `scripts/scan_docs.py <scope>` to produce an inventory + fact base.

Decision point: If scope or authoritative source is unclear, ask the user before analyzing.

## Step 2 — Extract

Goal: turn prose into comparable facts, each with a source location.

Build these fact tables (record `value | file | section/line`):

- [ ] Terminology: system/module/component names, entity/attribute/field names, API/endpoint/method names, business terms, abbreviations.
- [ ] Entities & data: entity definitions, attributes + data types, primary/foreign keys, nullability, enum values, relationships, lifecycle.
- [ ] Requirements: requirement IDs (FR/UC/BR/NFR/AC/TC…), statements, preconditions/postconditions.
- [ ] Business rules: rule IDs and their exact conditions/thresholds.
- [ ] API: endpoints + HTTP methods, request/response schemas, field names/types, auth, error codes.
- [ ] Architecture: components, responsibilities, protocols, dependencies, integration patterns, deployment.
- [ ] Workflow & state: process steps, state transitions, sequence/activity/state diagram elements, exception/alternative flows.
- [ ] References: section numbers, cross-references, figure/table refs, internal links, requirement IDs, doc refs.

## Step 3 — Analyze

Goal: find contradictions, not just differences.

- [ ] Compare each fact against related facts in the same document (internal consistency).
- [ ] Compare across documents that depend on each other (cross-document consistency).
- [ ] Walk the dimensions in [dimensions.md](./dimensions.md); tick each dimension.
- [ ] Distinguish real contradictions from synonymous phrasing (meaning over keywords).
- [ ] For each candidate issue, capture evidence (file + section/line) and the conflicting values.
- [ ] Classify direct contradictions (A says X, B says not-X) vs indirect (implied by combination of facts).

## Step 4 — Classify

For every finding record:

- Finding ID (sequential, e.g. F-001).
- Category (one of the dimensions A–H).
- Severity (Critical/High/Medium/Low) — see [reporting.md](./reporting.md).
- Affected documents + sections.
- Evidence (citations).
- Description (what conflicts, with the conflicting values).
- Related inconsistencies (other Finding IDs).
- Potential impact.
- Proposed resolution + auto-fix group (A/B/C).

## Step 5 — Resolve

Goal: decide the correct value or escalate.

- [ ] Determine the source of truth using the hierarchy in [source-of-truth.md](./source-of-truth.md).
- [ ] Check version, approval status, and explicit decisions. Newest ≠ correct by default.
- [ ] Assign auto-fix group per [auto-fix-policy.md](./auto-fix-policy.md).
- [ ] If no authoritative source exists → mark **Unresolved Conflict**, list options + impact, ask the user. Do NOT guess.
- [ ] Identify the blast radius: every section/document that must change to stay consistent.

## Step 6 — Fix

- [ ] Apply Group A fixes automatically.
- [ ] Apply Group B fixes only with recorded evidence + reason.
- [ ] Never apply Group C without explicit user confirmation.
- [ ] Preserve structure/format; change only what is necessary; do not delete without evidence.
- [ ] Keep unrelated content untouched.
- [ ] Record before/after for each change (file, section, before, after, reason).
- [ ] Prefer a separate revised copy or version control; do not overwrite originals without permission.

## Step 7 — Validate

- [ ] Re-run `scripts/check_consistency.py <scope>` and the semantic checks.
- [ ] Confirm each fixed finding is actually resolved.
- [ ] Check related references and dependent sections for fallout.
- [ ] Look for regressions / newly introduced inconsistencies (e.g. a renamed entity not updated everywhere).
- [ ] Emit the final report (Executive Summary, Findings, Change Log, Unresolved, Validation).

## Completion Criteria

The task is complete only when: every finding has a status (Fixed / Unresolved), every change is logged with before/after, validation re-ran clean (or remaining issues are listed as Unresolved with options), and the report is written.