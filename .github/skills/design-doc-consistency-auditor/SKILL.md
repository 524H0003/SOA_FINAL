---
name: design-doc-consistency-auditor
description: 'Audit and fix consistency across software design documents (SRS, SDD, HLD/LLD, architecture, database/API specs, business rules, Use Cases, sequence/activity/state diagrams). Use when asked to check, review, reconcile, or fix contradictions, terminology drift, entity/API/data mismatches, workflow vs state-diagram conflicts, broken cross-references, or requirement-ID inconsistencies across one or many docs (Markdown, text, JSON, YAML, PlantUML). Produces a findings report, safe auto-fixes, change log, and unresolved-conflict list.'
argument-hint: 'Scope: files/folders to audit (e.g. docs/, docs/usecase/, or a single file)'
user-invocable: true
---

# Design Document Consistency Auditor & Fixer

Audit a single design document or a set of design documents, detect inconsistencies, fix what is provably safe, and report what needs a human decision. The skill never invents facts and never silently changes requirements, architecture, or design decisions.

## When to Use

Trigger this skill for requests such as: "check the design docs for consistency", "find contradictions between the API spec and the database design", "the Use Case and the state diagram disagree", "reconcile terminology across documents", "fix broken cross-references / requirement IDs", or "audit and fix the documentation set". Works for SRS, SDD, HLD, LLD, system architecture, database design, API specs, business rules, functional specs, Use Cases, and sequence/activity/state diagrams in Markdown, text, JSON, YAML, and PlantUML.

## Operating Principles (read first)

1. **Evidence or silence.** Every finding cites file + section/line. No citation means no finding.
2. **No unfounded change.** Never modify business requirements, system architecture, or design decisions without an authoritative source. When the source of truth is unknown, mark **Unresolved Conflict** and ask.
3. **Source of truth is earned, not voted.** Frequency of appearance does NOT establish correctness. Follow the hierarchy in [references/source-of-truth.md](./references/source-of-truth.md).
4. **Meaning over keywords.** Compare semantics in context; do not flag two different phrasings that mean the same thing.
5. **Minimal diff.** Preserve original structure/format. Change only what is necessary. Never delete information without evidence.
6. **Re-validate after fixing.** A fix that introduces a new inconsistency is a regression and must be caught.

## Procedure

Follow the seven steps in order. Detailed checklists per step are in [references/workflow.md](./references/workflow.md).

1. **Discover** — Determine scope, list files, classify document type/version, identify the source-of-truth document(s) and dependencies. Use [scripts/scan_docs.py](./scripts/scan_docs.py) to inventory files and extract a first-pass fact base.
2. **Extract** — Build fact tables: terminology, entities/attributes, requirements, business rules, API endpoints/schemas, components, states/transitions, references/IDs. Record the source location of each fact.
3. **Analyze (Mechanical)** — Compare related facts within and across documents using the dimensions in [references/dimensions.md](./references/dimensions.md). Detect direct and indirect contradictions. Run [scripts/check_consistency.py](./scripts/check_consistency.py) for mechanical checks (numbering, cross-references, IDs, naming, endpoints).
4. **Analyze (Semantic)** — Perform deep semantic consistency audit across all documents per [references/semantic-dimensions.md](./references/semantic-dimensions.md):
   - **Business Logic & Flows**: Cross-check Use Case narratives, sequence diagrams, activity diagrams, and state machines for step alignment, branching conditions, and state transitions.
   - **Data & Entities**: Verify field names, types, constraints, enums, and relationships across API specs, architecture docs, database designs, and test plans.
   - **Business Rules & Constraints**: Ensure thresholds, permissions, roles, error codes, and invariants are identical across all documents.
   - **Terminology & Definitions**: Detect same-name-different-meaning and different-name-same-meaning; enforce glossary alignment.
   - **Architecture & Integration**: Validate component responsibilities, communication patterns (sync/async), protocols, and deployment topology consistency.
5. **Classify** — For each finding assign Category, Severity (Critical/High/Medium/Low), affected docs/sections, evidence, and impact. Use the severity rubric in [references/reporting.md](./references/reporting.md).
6. **Resolve** — Determine the source of truth via the hierarchy. Decide the auto-fix group (A/B/C) per [references/auto-fix-policy.md](./references/auto-fix-policy.md). Group C is never auto-fixed.
7. **Fix** — Apply only Group A and well-evidenced Group B edits. Record before/after for each change. Use [scripts/check_consistency.py](./scripts/check_consistency.py) to locate mechanical issues.
8. **Validate** — Re-run both mechanical and semantic checks, confirm each fix resolved its finding, check for regressions, and emit the final report.

## Auto-fix Groups (summary)

- **Group A – Safe to fix:** spelling, non-standard naming once a glossary exists, wrong section/figure/table references, numbering, copy errors where the authoritative value is unambiguous. Fix automatically.
- **Group B – Fix with evidence:** fixable from an authoritative/approved document. Fix, but record the evidence and reason.
- **Group C – Require human decision:** conflicting business rules, requirements, architecture, design trade-offs, or anything with no authoritative source. Do NOT fix; list options and ask.

Full criteria: [references/auto-fix-policy.md](./references/auto-fix-policy.md).

## Output

Produce a report with: Executive Summary, Findings Report, Change Log, Unresolved Issues, Validation Report. Exact templates and field definitions are in [references/reporting.md](./references/reporting.md). Write the report to a file (e.g. `docs/consistency-report.md`) unless the user asks for inline output.

## Change Management

Do not overwrite originals without permission. Prefer a separate revised copy or rely on version control. Keep unrelated content untouched. Log every change (file, section, before, after, reason).

## Resources

- [references/workflow.md](./references/workflow.md) — step-by-step checklists and decision points.
- [references/dimensions.md](./references/dimensions.md) — mechanical consistency dimensions (A–H) with concrete checks.
- [references/semantic-dimensions.md](./references/semantic-dimensions.md) — deep semantic audit dimensions (logic/flows, data/schema, business rules, terminology, architecture, traceability).
- [references/source-of-truth.md](./references/source-of-truth.md) — source-of-truth hierarchy and conflict handling.
- [references/auto-fix-policy.md](./references/auto-fix-policy.md) — Group A/B/C criteria and rules.
- [references/reporting.md](./references/reporting.md) — severity rubric and report templates.
- [scripts/scan_docs.py](./scripts/scan_docs.py) — inventory docs and extract a first-pass fact base (JSON).
- [scripts/check_consistency.py](./scripts/check_consistency.py) — mechanical checks: numbering, cross-references, IDs, glossary naming.
- [tests/run_tests.py](./tests/run_tests.py) — self-test covering the 8 required scenarios.

## Quick Start

1. Run `python3 .github/skills/design-doc-consistency-auditor/scripts/scan_docs.py <scope>` to inventory and extract facts.
2. Run `python3 .github/skills/design-doc-consistency-auditor/scripts/check_consistency.py <scope>` for mechanical findings.
3. Analyze semantically per [references/dimensions.md](./references/dimensions.md) and [references/semantic-dimensions.md](./references/semantic-dimensions.md); classify and resolve per the references.
4. Apply Group A/B fixes, re-run scripts, and write the report.
