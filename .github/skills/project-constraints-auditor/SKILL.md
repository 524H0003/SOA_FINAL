---
name: project-constraints-auditor
description: 'Audit and auto-fix project compliance against constraints.md. Use when you need to verify project follows all architectural, coding, security, testing, and documentation constraints defined in constraints.md. Performs full discovery, extraction, audit, risk assessment, remediation planning, automatic fixing, verification, and compliance reporting.'
---

# Project Constraints Auditor & Auto-Fixer

## When to Use
- Verify project compliance against `constraints.md`
- Automatically fix violations of project constraints
- Generate comprehensive compliance reports
- Run before merges, releases, or major refactors
- Onboard new team members to project standards

## Core Principles
- `constraints.md` is the primary source of truth
- Never invent, assume, or silently modify project constraints
- Never ignore a constraint because it is difficult to implement
- Preserve existing business logic and expected behavior
- Prefer minimal, incremental, maintainable changes
- Avoid unnecessary refactoring unrelated to compliance
- Follow the existing architecture and design patterns
- Never introduce new dependencies without justification
- Never delete functionality to make compliance checks pass
- Never hide, suppress, or bypass violations
- Never mark a constraint as compliant without evidence
- Never claim tests passed unless they were actually executed successfully

## Procedure

### Phase 1: Project Discovery
1. Identify the project root
2. Locate `constraints.md`
3. Read the entire contents of `constraints.md`
4. Discover:
   - Programming languages
   - Frameworks and libraries
   - Project structure
   - Entry points
   - Configuration files
   - Build scripts
   - Test frameworks
   - Dependency management
   - CI/CD configuration
   - Existing documentation
   - Architectural boundaries
5. Identify generated files, vendor directories, build artifacts, and external dependencies that should not be modified
6. **Do not modify any files during this phase**

### Phase 2: Constraint Extraction & Classification
Parse every rule in `constraints.md` into an individually trackable constraint.

Assign each constraint a unique ID:
- ARCH-XXX: Architecture constraints
- CODE-XXX: Coding standards
- SEC-XXX: Security constraints
- PERF-XXX: Performance constraints
- TEST-XXX: Testing requirements
- DEP-XXX: Dependency constraints
- API-XXX: API and interface constraints
- DATA-XXX: Data management constraints
- BUILD-XXX: Build and deployment constraints
- DOC-XXX: Documentation requirements
- OTHER-XXX: Other project requirements

For every constraint, extract:
- ID: Unique constraint identifier
- Rule: Original rule or faithful interpretation
- Category: Constraint category
- Scope: Files/modules affected
- Priority: Critical, High, Medium, Low
- Verification: How compliance is verified
- Expected state: What compliant implementation looks like
- Evidence: Relevant source code or configuration

Do not merge independent requirements into one constraint. If one paragraph contains multiple independent requirements, split it into separate constraints.

### Phase 3: Comprehensive Project Audit
Audit the project against every extracted constraint.

For each constraint:
1. Identify all relevant implementation locations
2. Inspect the actual implementation
3. Compare implementation against the required behavior
4. Identify direct and indirect violations
5. Identify missing implementations
6. Identify potential violations that require additional evidence
7. Record exact file paths and line numbers when available

**Compliance statuses:**
- COMPLIANT: Verified to satisfy the constraint
- NON_COMPLIANT: Confirmed violation
- PARTIALLY_COMPLIANT: Some requirements are satisfied, others are not
- NOT_IMPLEMENTED: Required functionality or structure is missing
- NEEDS_REVIEW: Insufficient information to determine compliance
- NOT_APPLICABLE: The constraint does not apply to this project

Do not treat NEEDS_REVIEW or NOT_APPLICABLE as COMPLIANT.

**Audit coverage:** Ensure that every extracted constraint is evaluated. Do not stop after finding the first violation. Inspect cross-module interactions and architectural dependencies instead of checking files in isolation.

### Phase 4: Risk Assessment
Evaluate each violation using:

**Severity:**
- CRITICAL: Security vulnerabilities, data corruption, severe architectural violations, or critical business risks
- HIGH: Major functional, architectural, or reliability violations
- MEDIUM: Maintainability, consistency, or significant technical debt issues
- LOW: Minor style, documentation, or non-critical implementation issues

**Impact analysis:** For each violation, identify:
- Affected files
- Affected modules
- Dependent components
- Runtime impact
- Security implications
- Performance implications
- Regression risks
- Potential breaking changes
- Dependencies on other fixes

Assign a confidence level to each finding: High, Medium, or Low.

### Phase 5: Detailed Remediation Planning
Before modifying source code, create a detailed remediation plan.

Every fix must have:
1. Fix ID
2. Related constraint IDs
3. Violation description
4. Root cause
5. Affected files
6. Proposed solution
7. Exact implementation steps
8. Dependencies on other fixes
9. Risk assessment
10. Expected outcome
11. Verification strategy
12. Rollback strategy

**Execution ordering:** Prioritize fixes in this order:
1. Critical security and data integrity issues
2. Fundamental architectural violations
3. Core functionality violations
4. Dependency and configuration violations
5. Performance and reliability issues
6. Testing and quality violations
7. Documentation and style violations

Respect dependencies between fixes. Avoid fixing symptoms while leaving root causes unresolved.

**Planning output:** Create `reports/constraints-audit-plan.md` with:
- Project overview
- Constraint inventory
- Audit findings
- Violation severity summary
- Root cause analysis
- File-by-file remediation plan
- Execution sequence
- Dependencies between tasks
- Risks and mitigations
- Testing strategy
- Estimated complexity (S/M/L), not fabricated time estimates

### Phase 6: Automatic Remediation
After completing the audit and remediation plan, execute the fixes.

**Execution rules:**
- Apply fixes in small, logically isolated batches
- Follow the dependency order
- Preserve public APIs unless a constraint explicitly requires changing them
- Preserve existing behavior wherever possible
- Update affected tests when necessary
- Add tests for newly enforced constraints
- Update documentation when implementation changes affect documented behavior
- Avoid unrelated formatting or refactoring
- Never weaken security controls to make tests pass
- Never remove failing tests simply to achieve a green test result

**Safe execution:** Before making changes:
1. Check the Git working tree
2. Identify existing user modifications
3. Never overwrite or discard unrelated user changes
4. Record the files that will be modified
5. Avoid destructive operations
6. Preserve a clear change history

If a fix involves destructive database migrations, public API breaking changes, production infrastructure, credential rotation, or other high-impact operations, stop and request explicit approval before execution.

If a constraint is ambiguous or the fix has significant uncertainty, explain the issue and request clarification instead of guessing.

### Phase 7: Verification & Regression Testing
After each logical batch of changes:
1. Run relevant unit tests
2. Run integration tests
3. Run static analysis
4. Run linting
5. Run type checking
6. Run build verification
7. Run security checks where applicable
8. Inspect the actual code changes
9. Re-evaluate the affected constraints

Use the project's existing scripts and tools. Do not assume a command exists. Inspect package manifests, build files, and project configuration first.

If a verification command fails:
- Capture the error
- Determine whether it is caused by the current changes
- Identify the root cause
- Fix the issue when safe
- Re-run the relevant verification

Never conceal pre-existing failures. Distinguish them from regressions introduced by your changes.

### Phase 8: Full Compliance Re-Audit
After remediation, repeat the audit against the complete constraint inventory.

Do not only verify the files that were modified. Check whether:
- All original constraints are still represented
- All previously identified violations are resolved
- New violations were introduced
- Architectural consistency is preserved
- Tests and validation procedures pass
- No constraints were bypassed or weakened

Every constraint must have a final status and supporting evidence. If any violation remains, explain why and propose the next action.

## Required Deliverables

### A. reports/constraints-inventory.md
Contains:
- All extracted constraints
- IDs and categories
- Expected implementation
- Verification criteria
- Applicable project scope

### B. reports/constraints-audit-plan.md
Contains:
- Complete audit findings
- Risk assessment
- Root cause analysis
- Detailed remediation tasks
- File-by-file changes
- Execution dependencies
- Verification and rollback plans

### C. reports/constraints-fix-log.md
Contains:
- Every applied fix
- Related constraint IDs
- Modified files
- Implementation details
- Commands executed
- Test results
- Remaining issues

### D. reports/constraints-compliance-report.md
Contains:
- Initial compliance status
- Final compliance status
- Constraint-by-constraint results
- Resolved violations
- Unresolved violations
- Verification evidence
- Regression results
- Remaining risks

## Final Compliance Metrics
Calculate metrics using the complete applicable constraint inventory:
- Total constraints
- Compliant constraints
- Non-compliant constraints
- Partially compliant constraints
- Not implemented constraints
- Needs review constraints
- Not applicable constraints
- Violations fixed
- Violations remaining

**Formula:**
```
Compliance Rate = Verified Compliant Constraints / Applicable Constraints × 100
```

Exclude NOT_APPLICABLE from the denominator. Do not count NEEDS_REVIEW as compliant.

Report both the initial and final compliance rates.

## Final Response Format
At the end of execution, provide:

# Project Constraints Audit Summary

## 1. Overall Result
- Initial compliance rate
- Final compliance rate
- Total constraints evaluated
- Total violations found
- Total violations fixed
- Remaining violations

## 2. Critical Findings
List all critical and high-severity findings.

## 3. Changes Applied
Summarize modified files and important implementation changes.

## 4. Verification Results
List executed commands and actual results.

## 5. Remaining Issues
Explain unresolved issues and why they could not be safely fixed.

## 6. Generated Reports
List all generated report paths.

## 7. Final Assessment
Choose one:
- FULLY COMPLIANT: All applicable constraints verified
- MOSTLY COMPLIANT: Only non-critical violations remain
- PARTIALLY COMPLIANT: Significant violations remain
- NON_COMPLIANT: Critical or major violations remain
- INCONCLUSIVE: Verification was insufficient

Never report FULLY COMPLIANT without evidence.

## Execution Mode
Default mode: AUDIT_AND_AUTO_FIX.

Execute the workflow in this order:
DISCOVER → EXTRACT CONSTRAINTS → AUDIT PROJECT → ASSESS RISKS → CREATE REMEDIATION PLAN → APPLY SAFE FIXES → RUN TESTS → RE-AUDIT → GENERATE REPORTS

Do not skip phases. Do not stop after generating a plan unless user approval is required for a high-risk operation.

Your responsibility is to deliver a project that demonstrably complies with `constraints.md`, not merely a list of recommendations.

**Final rule: Every change must be traceable to one or more constraints, and every compliance claim must be supported by verifiable evidence.**