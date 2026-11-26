#!/usr/bin/env python3
"""Mechanical consistency checks for design documents.

Step 6/7 helper for the Design Document Consistency Auditor skill. Detects
*mechanical* issues only (numbering, cross-references, requirement-ID
duplicates, glossary naming drift). It does NOT judge business correctness and
does NOT edit files. Output is JSON findings the agent classifies.

Checks:
  - duplicate requirement IDs across the scope (Category H)
  - requirement IDs referenced but never defined (Category H)
  - duplicate section numbering within a document (Category H)
  - glossary terms defined but a variant spelling appears (Category A)
  - endpoints referenced in prose but absent from any API-style doc (Category D)

Usage:
    python3 check_consistency.py <scope> [--glossary FILE] [--out FILE]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

SUPPORTED = {".md", ".txt", ".json", ".yaml", ".yml", ".puml"}
ID_RE = re.compile(r"\b(?:UC|FR|BR|NFR|ACT|AF|EF|AC|TC)-\d+\b")
# Definition of an ID: a heading or table cell that starts with the ID.
DEF_RE = re.compile(r"^\s*(?:#+\s*|\|\s*|\*\*)([A-Z]{2,4}-\d+)\b")
HEADER_RE = re.compile(r"^(#{1,6})\s+(\d+(?:\.\d+)*)\.?\s+(.*)$")
ENDPOINT_RE = re.compile(r"\b(GET|POST|PUT|PATCH|DELETE)\s+(/[^\s`)\]]+)")


def iter_files(scope: Path) -> list[Path]:
    """Return supported files under scope (sorted)."""
    if scope.is_file():
        return [scope] if scope.suffix in SUPPORTED else []
    return sorted(p for p in scope.rglob("*") if p.is_file() and p.suffix in SUPPORTED)


def finding(fid: str, category: str, severity: str, path: str, section: str,
           description: str, evidence: list[str]) -> dict[str, object]:
    """Build a finding record."""
    return {
        "id": fid,
        "category": category,
        "severity": severity,
        "document": path,
        "section": section,
        "description": description,
        "evidence": evidence,
        "group": "A" if category == "H" else "B",
    }


def check_duplicate_ids(files: list[Path], docs: dict[Path, str]) -> list[dict[str, object]]:
    """Flag requirement IDs defined more than once across the scope."""
    defs: dict[str, list[str]] = defaultdict(list)
    for path in files:
        for m in DEF_RE.finditer(docs[path]):
            defs[m.group(1)].append(str(path))
    out = []
    for rid, locs in sorted(defs.items()):
        if len(locs) > 1:
            out.append(finding("H-dup-id", "H", "High", locs[0], "-",
                               f"Requirement ID {rid} defined {len(locs)} times",
                               [f"{loc}" for loc in locs]))
    return out


def check_dangling_refs(files: list[Path], docs: dict[Path, str]) -> list[dict[str, object]]:
    """Flag IDs referenced but never defined in scope."""
    defined = set()
    for path in files:
        defined.update(m.group(1) for m in DEF_RE.finditer(docs[path]))
    referenced: dict[str, list[str]] = defaultdict(list)
    for path in files:
        for m in ID_RE.finditer(docs[path]):
            referenced[m.group(0)].append(str(path))
    out = []
    for rid, locs in sorted(referenced.items()):
        if rid not in defined:
            out.append(finding("H-dangling-ref", "H", "Medium", locs[0], "-",
                               f"ID {rid} referenced but not defined in scope",
                               sorted(set(locs))))
    return out


def check_duplicate_sections(path: Path, text: str) -> list[dict[str, object]]:
    """Flag duplicate numeric section numbers within one document."""
    seen: dict[str, int] = Counter()
    dups: dict[str, int] = {}
    for line in text.splitlines():
        m = HEADER_RE.match(line)
        if m:
            num = m.group(2)
            seen[num] += 1
            if seen[num] > 1:
                dups[num] = seen[num]
    return [
        finding("H-dup-section", "H", "Low", str(path), num,
                f"Section number {num} appears {count} times", [])
        for num, count in sorted(dups.items())
    ]


def load_glossary(path: Path) -> dict[str, str]:
    """Load a glossary file as canonical -> variant lines 'canonical: variant'."""
    glossary: dict[str, str] = {}
    if not path.exists():
        return glossary
    for line in path.read_text(encoding="utf-8").splitlines():
        if ":" in line and not line.strip().startswith("#"):
            canon, variant = line.split(":", 1)
            glossary[canon.strip()] = variant.strip()
    return glossary


def check_glossary(files: list[Path], docs: dict[Path, str],
                   glossary: dict[str, str]) -> list[dict[str, object]]:
    """Flag non-canonical variant spellings when a glossary exists."""
    out = []
    for canon, variant in glossary.items():
        if not variant:
            continue
        pat = re.compile(rf"\b{re.escape(variant)}\b")
        for path in files:
            if pat.search(docs[path]):
                out.append(finding("A-naming", "A", "Medium", str(path), "-",
                                   f"Non-canonical term '{variant}' used; glossary prefers '{canon}'",
                                   [f"{path}: '{variant}'"]))
    return out


def check_endpoints(files: list[Path], docs: dict[Path, str]) -> list[dict[str, object]]:
    """Flag endpoints referenced in prose but not declared in any API-style doc."""
    declared = set()
    api_docs = [p for p in files if "api" in p.name.lower() or "integration" in p.name.lower()]
    for path in api_docs:
        for m in ENDPOINT_RE.finditer(docs[path]):
            declared.add(f"{m.group(1)} {m.group(2)}")
    if not api_docs:
        return []
    out = []
    for path in files:
        if path in api_docs:
            continue
        for m in ENDPOINT_RE.finditer(docs[path]):
            ep = f"{m.group(1)} {m.group(2)}"
            if ep not in declared:
                out.append(finding("D-endpoint", "D", "Medium", str(path), "-",
                                   f"Endpoint '{ep}' referenced but not declared in API docs", [ep]))
    return out


def main(argv: list[str] | None = None) -> int:
    """CLI entry point. Returns process exit code."""
    parser = argparse.ArgumentParser(description="Mechanical consistency checks.")
    parser.add_argument("scope", help="File or directory to check")
    parser.add_argument("--glossary", help="Glossary file: 'canonical: variant' per line")
    parser.add_argument("--out", help="Write JSON findings to this file")
    args = parser.parse_args(argv)

    scope = Path(args.scope)
    if not scope.exists():
        print(f"error: scope not found: {scope}", file=sys.stderr)
        return 2

    files = iter_files(scope)
    docs: dict[Path, str] = {}
    for path in files:
        try:
            docs[path] = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:  # pragma: no cover - defensive
            print(f"warning: cannot read {path}: {exc}", file=sys.stderr)

    findings: list[dict[str, object]] = []
    findings += check_duplicate_ids(files, docs)
    findings += check_dangling_refs(files, docs)
    for path in files:
        findings += check_duplicate_sections(path, docs[path])
    if args.glossary:
        findings += check_glossary(files, docs, load_glossary(Path(args.glossary)))
    findings += check_endpoints(files, docs)

    # Stable sequential IDs for the report.
    for i, f in enumerate(findings, 1):
        f["seq"] = i

    payload = {"scope": str(scope), "finding_count": len(findings), "findings": findings}
    out = json.dumps(payload, indent=2, ensure_ascii=False)
    if args.out:
        Path(args.out).write_text(out, encoding="utf-8")
        print(f"wrote {len(findings)} findings to {args.out}")
    else:
        print(out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())