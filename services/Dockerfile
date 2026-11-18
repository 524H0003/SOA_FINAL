FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Build argument to specify which service to build
ARG SERVICE_NAME

# Install only the selected service and its local shared runtime dependency.
# The parent pyproject.toml is quality configuration, not an installable project.
COPY ./shared /opt/packages/shared
COPY ./${SERVICE_NAME}/pyproject.toml /opt/packages/service/pyproject.toml
COPY ./${SERVICE_NAME}/app /opt/packages/service/app
RUN pip install --no-cache-dir /opt/packages/shared /opt/packages/service

# app and shared are installed namespace packages; no dev/test extras in production.
EXPOSE 80

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "80"]