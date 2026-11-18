# Repository instructions

- Read and follow `CONSTRAINTS.md` before creating or changing code anywhere in this repository. It is the authoritative technical policy; do not duplicate or weaken it here.
- Python metadata, dependencies and tool settings belong only in `pyproject.toml`. Use `services/pyproject.toml` for the backend and the independent manifest for `services/test-utils`. Never create requirements files or standalone Python tool configurations.
- Preserve existing user changes. Do not create `__init__.py` files.
- Follow the isolated service checks documented in `README.md` and `.github/workflows/ci.yml`: strict mypy, Ruff lint and format check, and pytest unit/integration tests with at least 80% coverage for each service. Check shared code and test utilities when affected.
- Services share the `app` namespace: check/test them in separate processes. Select central configuration explicitly; never mask missing tests, typing/lint errors or coverage deficits with exclusions, blanket suppressions or lower thresholds.
- Report commands actually executed, their results and per-service coverage. If a gate fails or cannot run, report the blocker explicitly; configuration changes alone do not establish compliance. Existing legacy failures do not permit new violations.
