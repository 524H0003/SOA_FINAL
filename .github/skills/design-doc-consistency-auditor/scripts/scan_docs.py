#!/usr/bin/env python3
"""Inventory design documents and extract a first-pass fact base.

This is a *mechanical* helper for Step 1 (Discover) and Step 2 (Extract) of the
Design Document Consistency Auditor skill. It does NOT decide correctness and
does NOT edit files. It produces JSON the agent reads to reason about
consistency.

Usage:
    python3 scan_docs.py <scope> [--out FILE]

<scope> is a file or directory. Supported extensions: .md, .txt, .json, .yaml,
.yml, .puml. Output is JSON to stdout (or --out FILE) with:
  - documents: inventory (path, type, version hints)
  - facts: extracted terminology, requirement IDs, endpoints, references
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

SUPPORTED = {".md", ".txt", ".json", ".yaml", ".yml", ".puml"}

# Requirement / identifier families used by the project (UC, FR, BR, ...).
ID_FAMILY = r"(?:UC|FR|BR|NFR|ACT|AF|EF|AC|TC)"
ID_RE = re.compile(rf"\b{ID_FAMILY}-\d+\b")
# Markdown section headers.
HEADER_RE = re.compile(r"^(#{1,6})\s+(.*)$")
# API endpoints (REST-ish).
ENDPOINT_RE = re.compile(r"\b(GET|POST|PUT|PATCH|DELETE)\s+(/[^\s`)\]]+)")
# PlantUML entity/class/actor declarations.
PUML_DECL_RE = re.compile(
    r"^\s*(?:entity|class|actor|object|interface|enum)\s+([\w.-]+)", re.MULTILINE
)
# Simple key: value lines (YAML/JSON-ish and bold markdown field rows).
KV_RE = re.compile(r"^\s*[-*]?\s*\*{0,2}([\w ()]+?)\*{0,2}\s*[:|]\s*(.+?)\s*$")


def classify(path: Path) -> str:
    """Return a coarse document-type label based on filename/content hints."""
    name = path.name.lower()
    if path.suffix == ".puml":
        return "diagram"
    if "usecase" in name or "use_case" in name:
        return "use-case"
    if "architect" in name:
        return "architecture"
    if "api" in name or "integration" in name:
        return "api-spec"
    if "database" in name or "schema" in name or "db" in name:
        return "database-design"
    if "requirement" in name or name.startswith("srs"):
        return "srs"
    if "design" in name or name.startswith("sdd"):
        return "sdd"
    return "general"


def version_hints(text: str) -> list[str]:
    """Extract version-like tokens (v1.0, v2, 1.2.3)."""
    return sorted(set(re.findall(r"\bv?\d+\.\d+(?:\.\d+)?\b", text)))[:10]


def extract(path: Path, text: str) -> dict[str, object]:
    """Extract a fact record for one document."""
    headers = [m.group(2).strip() for m in (HEADER_RE.match(ln) for ln in text.splitlines()) if m]
    facts: dict[str, object] = {
        "path": str(path),
        "type": classify(path),
        "versions": version_hints(text),
        "headers": headers,
        "requirement_ids": sorted(set(ID_RE.findall(text))),
        "endpoints": sorted({f"{m.group(1)} {m.group(2)}" for m in ENDPOINT_RE.finditer(text)}),
        "puml_entities": sorted(set(PUML_DECL_RE.findall(text))) if path.suffix == ".puml" else [],
        "references": sorted(set(re.findall(r"§\s*[\w.]+|see\s+[\w.-]+", text, re.IGNORECASE)))[:50],
    }
    return facts


def iter_files(scope: Path) -> list[Path]:
    """Return supported files under scope (sorted)."""
    if scope.is_file():
        return [scope] if scope.suffix in SUPPORTED else []
    return sorted(p for p in scope.rglob("*") if p.is_file() and p.suffix in SUPPORTED)


def main(argv: list[str] | None = None) -> int:
    """CLI entry point. Returns process exit code."""
    parser = argparse.ArgumentParser(description="Inventory design docs and extract facts.")
    parser.add_argument("scope", help="File or directory to scan")
    parser.add_argument("--out", help="Write JSON to this file instead of stdout")
    args = parser.parse_args(argv)

    scope = Path(args.scope)
    if not scope.exists():
        print(f"error: scope not found: {scope}", file=sys.stderr)
        return 2

    files = iter_files(scope)
    facts = []
    for path in files:
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:  # pragma: no cover - defensive
            print(f"warning: cannot read {path}: {exc}", file=sys.stderr)
            continue
        facts.append(extract(path, text))

    payload = {"scope": str(scope), "document_count": len(facts), "facts": facts}
    out = json.dumps(payload, indent=2, ensure_ascii=False)
    if args.out:
        Path(args.out).write_text(out, encoding="utf-8")
        print(f"wrote {len(facts)} document facts to {args.out}")
    else:
        print(out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())