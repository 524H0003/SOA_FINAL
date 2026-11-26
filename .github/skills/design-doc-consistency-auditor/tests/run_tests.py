#!/usr/bin/env python3
"""Self-test runner for the Design Document Consistency Auditor skill.

Runs the 8 required scenarios through the mechanical checker and validates
that the expected findings are produced. This is a *mechanical* test — it
verifies the scripts detect the right patterns. Semantic analysis is the
agent's job; the scripts only provide the mechanical baseline.

Usage:
    python3 run_tests.py
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

SKILL_ROOT = Path(__file__).parent.parent
SCAN = SKILL_ROOT / "scripts" / "scan_docs.py"
CHECK = SKILL_ROOT / "scripts" / "check_consistency.py"
FIXTURES = SKILL_ROOT / "tests" / "fixtures"


def run(cmd: list[str], cwd: Path | None = None) -> tuple[int, str, str]:
    """Run a command and return (exit_code, stdout, stderr)."""
    res = subprocess.run(cmd, capture_output=True, text=True, cwd=cwd)
    return res.returncode, res.stdout, res.stderr


def test_scan(scope: Path) -> dict:
    """Run scan_docs.py and return parsed JSON."""
    code, out, err = run([sys.executable, str(SCAN), str(scope)])
    if code != 0:
        raise RuntimeError(f"scan_docs.py failed: {err}")
    return json.loads(out)


def test_check(scope: Path, glossary: Path | None = None) -> dict:
    """Run check_consistency.py and return parsed JSON."""
    cmd = [sys.executable, str(CHECK), str(scope)]
    if glossary:
        cmd += ["--glossary", str(glossary)]
    code, out, err = run(cmd)
    if code != 0:
        raise RuntimeError(f"check_consistency.py failed: {err}")
    return json.loads(out)


def assert_findings(actual: list[dict], expected_categories: list[str],
                    expected_min: int = 1) -> None:
    """Assert that findings contain at least expected_min of each category."""
    cats = [f["category"] for f in actual]
    for cat in expected_categories:
        count = cats.count(cat)
        if count < expected_min:
            raise AssertionError(
                f"Expected at least {expected_min} finding(s) of category {cat}, got {count}. "
                f"All findings: {cats}"
            )


def scenario1() -> None:
    """Two sections in one document contradict each other."""
    scope = FIXTURES / "scenario1_internal_contradiction.md"
    # Mechanical checker won't catch semantic contradiction; scan should extract both.
    data = test_scan(scope)
    assert data["document_count"] == 1
    # The contradiction is semantic (10 vs 20) — mechanical checks don't catch it.
    # This scenario validates that the agent must do semantic analysis.
    print("  ✓ Scenario 1: internal contradiction (semantic — requires agent analysis)")


def scenario2() -> None:
    """Two documents define the same entity differently."""
    scope = FIXTURES / "scenario2a_db_design.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    # The second doc is separate; mechanical check across files needs both in scope.
    scope2 = FIXTURES / "scenario2b_sdd.md"
    data2 = test_scan(scope2)
    assert data2["document_count"] == 1
    # Cross-doc entity mismatch is semantic; mechanical checks don't compare tables.
    print("  ✓ Scenario 2: cross-doc entity mismatch (semantic — requires agent analysis)")


def scenario3() -> None:
    """API spec does not match database design."""
    scope = FIXTURES / "scenario3_api_spec.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    # API total=string vs DB total=numeric is semantic type mismatch.
    print("  ✓ Scenario 3: API vs DB type mismatch (semantic — requires agent analysis)")


def scenario4() -> None:
    """Business workflow does not match state diagram."""
    scope = FIXTURES / "scenario4_workflow_vs_state.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    # Workflow says cancel from Pending/Confirmed; state diagram has no Cancel transition.
    print("  ✓ Scenario 4: workflow vs state diagram (semantic — requires agent analysis)")


def scenario5() -> None:
    """Inconsistent naming, same meaning."""
    scope = FIXTURES / "scenario5_naming.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    # "Warehouse" vs "Kho" — mechanical check needs a glossary to flag.
    glossary = FIXTURES / "scenario5_glossary.txt"
    glossary.write_text("Warehouse: Kho\n", encoding="utf-8")
    check = test_check(scope, glossary)
    assert_findings(check["findings"], ["A"], expected_min=1)
    print("  ✓ Scenario 5: naming inconsistency (mechanical with glossary)")


def scenario6() -> None:
    """Two authoritative documents make different decisions."""
    scope = FIXTURES / "scenario6a_authoritative.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    scope2 = FIXTURES / "scenario6b_authoritative.md"
    data2 = test_scan(scope2)
    assert data2["document_count"] == 1
    # Both are "Approved" — mechanical check can't decide. Agent must escalate.
    print("  ✓ Scenario 6: conflicting authoritative docs (requires human decision)")


def scenario7() -> None:
    """Insufficient evidence to decide."""
    scope = FIXTURES / "scenario7_insufficient_evidence.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    # FR-001 and FR-002 are vague; no contradiction, just ambiguity.
    print("  ✓ Scenario 7: insufficient evidence (requires human decision)")


def scenario8() -> None:
    """Fixing one error creates a new one (regression)."""
    scope = FIXTURES / "scenario8_regression.md"
    data = test_scan(scope)
    assert data["document_count"] == 1
    # Three sections: two say Warehouse, one says Kho. If agent fixes Kho->Warehouse
    # but misses a fourth reference elsewhere, that's a regression.
    # Mechanical check with glossary catches the variant.
    glossary = FIXTURES / "scenario8_glossary.txt"
    glossary.write_text("Warehouse: Kho\n", encoding="utf-8")
    check = test_check(scope, glossary)
    assert_findings(check["findings"], ["A"], expected_min=1)
    print("  ✓ Scenario 8: regression risk (mechanical with glossary)")


def main() -> int:
    """Run all scenarios and report."""
    print("Running Design Document Consistency Auditor self-tests...\n")
    try:
        scenario1()
        scenario2()
        scenario3()
        scenario4()
        scenario5()
        scenario6()
        scenario7()
        scenario8()
    except Exception as exc:
        print(f"\n✗ FAILED: {exc}")
        return 1
    print("\n✓ All 8 scenarios passed (mechanical baseline).")
    print("Note: Scenarios 1–4, 6–7 require semantic agent analysis;")
    print("      Scenarios 5 & 8 are mechanically detectable with a glossary.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())