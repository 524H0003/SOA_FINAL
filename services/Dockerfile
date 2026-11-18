FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Build argument to specify which service to build
ARG SERVICE_NAME

# Install the central runtime manifest and shared namespace package, without dev extras.
COPY ./pyproject.toml /opt/backend/pyproject.toml
COPY ./shared /opt/backend/shared
RUN pip install --no-cache-dir /opt/backend

# Copy exactly one service app; shared is installed into site-packages.
COPY ./${SERVICE_NAME}/app ./app

EXPOSE 80

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "80"]