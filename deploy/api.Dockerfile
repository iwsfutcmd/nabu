# syntax=docker/dockerfile:1.7
# The API (apps/api). Node runs its TypeScript, and the workspace packages' (ADR 0013), as source,
# and refuses TypeScript inside node_modules: so the image keeps the workspace's layout, where
# pnpm links the packages from outside node_modules.
#
#   docker build -f deploy/api.Dockerfile -t nabu-api .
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

# The workspace without the course audio, which only the bundles stage compiles from.
FROM node:22.23-slim AS source
WORKDIR /srv/nabu
COPY . .
RUN rm -rf courses/*/audio

FROM node:22.23-slim
ENV CI=1 NODE_ENV=production
WORKDIR /srv/nabu
RUN corepack enable
COPY --from=source /srv/nabu .
# The AI features read the courses' bundles (NABU_BUNDLES, by default the web app's).
COPY --from=bundles /srv/nabu/apps/web/public/bundles apps/web/public/bundles
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; \
    pnpm install --frozen-lockfile --prod --filter "@nabu/api..." \
    && rm -rf /root/.cache /root/.local/share/pnpm/store
USER node
EXPOSE 8787
# Migrations run on start (apps/api/src/db/index.ts).
CMD ["node", "apps/api/src/main.ts"]
