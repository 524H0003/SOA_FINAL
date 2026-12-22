# Source of Truth

How to decide which value is correct when documents disagree. **Frequency does not establish truth.** A value appearing in ten places is not correct just because it appears often.

## Hierarchy (highest to lowest)

1. **User-confirmed decision.** An explicit choice the user made in the current task or a recorded decision.
2. **Authoritative / approved document.** A document or requirement explicitly marked authoritative, approved, or normative.
3. **Versioned document with matching approval status.** A document whose version and approval state fit the decision at hand.
4. **Other related source documents.** Remaining documents that bear on the topic.
5. **Context inference.** Information inferred from surrounding context — treat as a **hypothesis only**, never as confirmed fact.

## Rules

- Do NOT pick a value as canonical merely because it is most frequent.
- Do NOT assume the newest document is correct by default; check version AND approval status AND explicit decisions.
- Do NOT infer business logic to fill a gap. If evidence is missing, it is missing.
- When the source of truth cannot be determined from levels 1–4, the conflict is **Unresolved**.

## Handling an Unresolved Conflict

1. Do not auto-fix the conflicting content.
2. Mark it **Unresolved Conflict** in the report.
3. Present the candidate options (each with its source citation).
4. Explain the impact of each option.
5. Ask the user to confirm which is authoritative.

## Recording the Decision

For every resolved conflict, record: the chosen value, the source-of-truth level used (1–5), the citation, and the auto-fix group. For every unresolved conflict, record the options and the question posed to the user.