# Reporting

Severity rubric, finding schema, and report templates.

## Severity Rubric

| Severity | Definition | Examples |
|----------|-----------|----------|
| Critical | Direct contradiction in a business rule, requirement, or architecture decision that changes system behavior. | Two approved docs state different refund policies; Use Case says "no refund" but architecture includes a refund flow. |
| High | Data/API/contract mismatch that would break integration or implementation. | API field type ≠ DB column type; endpoint in sequence diagram not in API spec. |
| Medium | Terminology drift or workflow/diagram mismatch that risks misunderstanding but has a clear resolution. | Same entity named differently with no glossary; state diagram missing a transition described in text. |
| Low | Numbering, reference, spelling, formatting with no behavioral impact. | Wrong section number; broken figure reference; typo in a label. |

## Finding Schema

Each finding must contain:

- **Finding ID** — sequential (F-001, F-002, …).
- **Category** — one of A–H (see dimensions.md).
- **Severity** — Critical / High / Medium / Low.
- **Document & section** — file path + section/line.
- **Evidence** — citations for each conflicting value.
- **Description** — what conflicts, with the actual conflicting values.
- **Related inconsistencies** — other Finding IDs.
- **Recommended resolution** — the fix and its auto-fix group (A/B/C).
- **Fix status** — Fixed / Unresolved / Not applicable.

## Report Templates

### A. Executive Summary

```
- Documents audited: <n>
- Total findings: <n>
- Fixed: <n> (Group A: <n>, Group B: <n>)
- Unresolved: <n> (Group C)
- Overall consistency: <High / Medium / Low> — <one-line justification>
```

### B. Findings Report

Repeat per finding:

```
### F-00X — <short title>
- Category: <A–H>
- Severity: <Critical/High/Medium/Low>
- Document & section: <file> §<section>
- Evidence:
  - <file> §<section>: "<value>"
  - <file> §<section>: "<conflicting value>"
- Description: <what conflicts>
- Related: <F-00Y, …>
- Recommended resolution: <fix> (Group <A/B/C>)
- Fix status: <Fixed / Unresolved>
```

### C. Change Log

| File | Section | Before | After | Reason |
|------|---------|--------|-------|--------|
| … | … | … | … | … |

### D. Unresolved Issues

```
### U-00X — <title>
- Why unresolved: <no authoritative source / conflicting approved docs>
- Options:
  1. <option> — source: <citation> — impact: <…>
  2. <option> — source: <citation> — impact: <…>
- Question for user: <what to confirm>
```

### E. Validation Report

```
- Re-ran checks: <commands/scripts>
- Fixed findings verified resolved: <n>/<n>
- Regressions / new inconsistencies: <list or "none">
- Remaining issues: <list or "none">
```