# syntax=docker/dockerfile:1.7
# The web app, built once and served by Caddy with the API behind it on the same origin
# (deploy/Caddyfile): VITE_NABU_API=/ means "this origin", so the image fits any domain.
#
#   docker build -f deploy/web.Dockerfile -t nabu-web .
#
# Behind a TLS-inspecting proxy, pass its CA as a build secret: --secret id=ca,src=<pem>.
# The course bundles (ADR 0178): the build context's, else compiled here (deploy/bundles.sh).
FROM node:22.23-slim AS bundles
ENV CI=1
WORKDIR /srv/nabu
RUN corepack enable
COPY --from=ghcr.io/astral-sh/uv:0.11.32 /uv /usr/local/bin/uv
ENV UV_LINK_MODE=copy UV_PYTHON_INSTALL_DIR=/opt/uv-python
COPY . .
RUN --mount=type=secret,id=ca,required=false sh deploy/bundles.sh

FROM node:22.23-slim AS build
ENV CI=1
WORKDIR /srv/nabu
RUN corepack enable
# The build's font step (ADR 0151) runs the pipeline's pinned fontTools through uv, which fetches a
# Python of its own (the image has none). That Python verifies the font's download against the system
# CA store, which the slim image lacks (Node carries its own): ca-certificates gives it one.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=ghcr.io/astral-sh/uv:0.11.32 /uv /usr/local/bin/uv
ENV UV_LINK_MODE=copy UV_PYTHON_INSTALL_DIR=/opt/uv-python
COPY . .
COPY --from=bundles /srv/nabu/apps/web/public/bundles apps/web/public/bundles
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; \
    pnpm install --frozen-lockfile --filter "@nabu/web..."
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export SSL_CERT_FILE=/run/secrets/ca; fi; \
    VITE_NABU_API=/ pnpm --filter @nabu/web build

FROM caddy:2.10-alpine
COPY --from=build /srv/nabu/apps/web/dist /srv/www
COPY deploy/Caddyfile /etc/caddy/Caddyfile
