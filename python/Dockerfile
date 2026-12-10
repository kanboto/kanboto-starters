# Production image: multi-stage, runtime dependencies only, non-root user, base images pinned by digest.
# Distroless runtime: Python 3.13 and its libraries, no shell, no package manager.
# One image for every component of the project: `scripts/compose.py` adds each module's extra to `uv sync`
# and its package after the last COPY of the build stage.
FROM ghcr.io/astral-sh/uv:0.12.24@sha256:3af4716e991d6956a41e573eab705d0ee08500cd829ed30293eb8472f372c65a AS uv

# The runtime image, as root: the virtual environment is built with the very interpreter it runs on. No shell
# in distroless, hence the exec form of RUN.
FROM gcr.io/distroless/python3-debian13:latest@sha256:d8a7b1a5a8bacc87574b8e37fafaa834f87acfca20ee2cbeddda6f4c8fa4764d AS build
COPY --from=uv /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never UV_PYTHON=/usr/bin/python3.13
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN ["uv", "sync", "--locked", "--no-dev", "--no-install-project"]
COPY common ./common
COPY migrations ./migrations
COPY alembic.ini ./

FROM gcr.io/distroless/python3-debian13:nonroot@sha256:ea9e345788506e3b546f48ac256f461ab4c98bd08360878ae27fb1ec500304f0
WORKDIR /app
COPY --from=build --chown=root:root /app /app
ENV PATH=/app/.venv/bin:$PATH PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
# The `nonroot` user of distroless images.
USER 65532
EXPOSE 8080
# Each component runs as `python -m <package>`: Kubernetes sets the command per component, and the default is
# the first module's.
ENTRYPOINT ["/app/.venv/bin/python", "-m"]
CMD ["api", "serve"]
