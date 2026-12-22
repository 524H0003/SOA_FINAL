# Repository instructions

- Read and follow `CONSTRAINTS.md` before creating or changing code anywhere in this repository. It is the authoritative technical policy; do not duplicate or weaken it here.
- Python metadata and dependencies belong in each service/package's own `pyproject.toml`, including `services/shared` and `services/test-utils`. `services/pyproject.toml` contains shared quality tool settings only, never project/build metadata or dependency lists. Never create requirements files or standalone Python tool configurations.
- Preserve existing user changes. Do not create `__init__.py` files.
- Follow the isolated service checks documented in `README.md` and `.github/workflows/ci.yml`: install/check each service in a separate environment, run strict mypy, Ruff lint and format check, and pytest unit/integration tests with at least 80% coverage for each service. Check shared code and test utilities when affected.
- Services share the `app` namespace: check/test them in separate processes. Select central configuration explicitly; never mask missing tests, typing/lint errors or coverage deficits with exclusions, blanket suppressions or lower thresholds.
- Report commands actually executed, their results and per-service coverage. If a gate fails or cannot run, report the blocker explicitly; configuration changes alone do not establish compliance. Existing legacy failures do not permit new violations.

- Khi tạo hoặc cập nhật tài liệu Use Case, tuân thủ mục 6 “Tài liệu Use Case” trong `CONSTRAINTS.md`.
- Khi thay đổi cấu hình Docker (docker-compose.yml, Dockerfile, nginx.conf, v.v.), phải chạy `docker-compose down` trước khi chạy `docker-compose up --build -d` để đảm bảo image được build lại và container được tạo mới với cấu hình mới nhất. Việc chỉ dùng `up -d --force-recreate` đôi khi không đủ để áp dụng thay đổi cấu hình nginx hoặc build context.
