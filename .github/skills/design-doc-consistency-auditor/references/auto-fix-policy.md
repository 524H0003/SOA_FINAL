# Auto-fix Policy

Classify every finding into exactly one group. The group determines whether the agent may edit the document.

## Group A — Safe to Fix (auto)

Criteria: the correct value is unambiguous and mechanical.

- Spelling / typo corrections.
- Naming made consistent once a standard glossary/terminology exists.
- Wrong section / figure / table references (target clearly identifiable).
- Numbering errors (section numbers, list numbering, requirement-ID sequence).
- Copy errors where the authoritative value is unambiguous (e.g. a value pasted from the wrong row, with the correct source clearly identified).

Action: fix automatically, log before/after.

## Group B — Fix with Evidence

Criteria: a clear basis exists in an authoritative/approved document (source-of-truth level 1–3), but the change is more than mechanical.

- A value that contradicts an approved spec, where the approved value is explicit.
- A field name/type that must match an authoritative data dictionary or API contract.
- A workflow step that must match an approved process definition.

Action: fix, but record the evidence citation and the reason in the Change Log. If evidence is weak or only inferential (level 4–5), downgrade to Group C.

## Group C — Require Human Decision (never auto-fix)

Criteria: the issue touches judgment or has no authoritative source.

- Conflicting business rules.
- Conflicting requirements.
- Architectural decisions.
- Design trade-offs.
- Any conflict with no identifiable source of truth (Unresolved Conflict).

Action: do NOT edit. List the options with citations and impact, and ask the user to confirm.

## Decision Rule

```
Is the correct value unambiguous and mechanical?        -> Group A
Else, is there an authoritative source (level 1-3)?     -> Group B (record evidence)
Else (judgment / trade-off / no source)                 -> Group C (ask user)
```

When in doubt, choose the more conservative group. Never auto-fix business requirements, architecture, or design decisions.