FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app:/shared \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Build argument to specify which service to build
ARG SERVICE_NAME

# Copy shared directory
COPY ./shared /shared

# Copy service-specific requirements.txt
COPY ./${SERVICE_NAME}/requirements.txt /requirements.txt
RUN pip install --no-cache-dir -r /requirements.txt

# Copy service-specific app
COPY ./${SERVICE_NAME}/app ./app

EXPOSE 80

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "80"]