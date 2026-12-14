# One container that serves the whole File Drawer site: the React website and
# the Python API. Render builds and runs it (see render.yaml).

# Stage 1: build the website into static files (HTML, JavaScript, CSS).
FROM node:20-slim AS website
WORKDIR /website
COPY src/frontend/package.json src/frontend/package-lock.json ./
RUN npm ci
COPY src/frontend/ ./
RUN npm run build

# Stage 2: install the Python package and add the built website to it.
FROM python:3.13-slim
WORKDIR /app
COPY pyproject.toml README.md LICENSE ./
COPY src/file_drawer/ src/file_drawer/
# The package version normally comes from git tags, which aren't copied into the image.
RUN SETUPTOOLS_SCM_PRETEND_VERSION=0.1.0 pip install --no-cache-dir .
COPY --from=website /website/dist /app/frontend
ENV FILE_DRAWER_FRONTEND=/app/frontend
# Keep the database and uploads on the persistent disk mounted at /var/data, and
# refuse to start without that disk, so no deploy can silently wipe the data.
ENV FILE_DRAWER_DATA=/var/data
ENV FILE_DRAWER_REQUIRE_DISK=1

# Render sets PORT; default to 8000 when running the image locally.
CMD uvicorn file_drawer.api:app --host 0.0.0.0 --port ${PORT:-8000}
