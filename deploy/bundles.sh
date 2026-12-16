#!/bin/sh
# The course bundles for an image (ADR 0178: built, never committed), run from the repository root
# in deploy/*.Dockerfile's `bundles` stage. Bundles already in the build context (CI's, or a host's
# `pnpm bundles`) are used as they are; otherwise every course is compiled here, which takes some
# minutes and the ICU headers (PyICU's number drills are part of a bundle).
set -eu
if [ -f apps/web/public/bundles/index.json ]; then
  echo "bundles: using apps/web/public/bundles from the build context"
  exit 0
fi
echo "bundles: none in the build context, so every course is compiled (pnpm bundles)"
if [ -f /run/secrets/ca ]; then
  export NODE_EXTRA_CA_CERTS=/run/secrets/ca SSL_CERT_FILE=/run/secrets/ca
fi
apt-get update
apt-get install -y --no-install-recommends ca-certificates g++ libicu-dev pkg-config
rm -rf /var/lib/apt/lists/*
# The compiler runs core through core-cli, on the workspace's Node packages.
pnpm install --frozen-lockfile --filter "@nabu/core-cli..."
cd pipeline
uv run --frozen --no-default-groups --group analyzers --group icu \
  nabu build ../courses --out ../apps/web/public/bundles
