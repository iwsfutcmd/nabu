#!/usr/bin/env bash
# Provision a fresh Debian/Ubuntu container (a cloud Claude Code session, a claude.ai environment) for nabu.
# Safe to run again. Run from anywhere: paths come from this file's place in the checkout.
#
#   bash scripts/setup-cloud.sh              # every uv group, CPU PyTorch included
#   bash scripts/setup-cloud.sh --no-torch   # skip the groups that pull in PyTorch (speech, omnivoice)
#
# System packages: ICU headers for PyICU (CLDR RBNF drills and transforms), eSpeak NG and ffmpeg (audio),
# poppler-utils (pdftoppm, to check reference-book spellings on a page image). Text extraction and OCR of the
# reference library happen outside this repo (ADR 0079), so no Tesseract here.
set -euo pipefail

torch=1
for arg in "$@"; do
  case "$arg" in
    --no-torch) torch=0 ;;
    -h|--help) sed -n '2,10p' "$0"; exit 0 ;;
    *) echo "setup-cloud: unknown option $arg" >&2; exit 2 ;;
  esac
done

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ "$(id -u)" -eq 0 ]; then sudo=""; else sudo="sudo"; fi
$sudo apt-get update -qq
$sudo apt-get install -y -qq --no-install-recommends \
  libicu-dev pkg-config g++ espeak-ng ffmpeg poppler-utils

if ! command -v uv >/dev/null 2>&1; then
  curl -LsSf https://astral.sh/uv/install.sh | sh
fi
export PATH="$HOME/.local/bin:$PATH"

if ! command -v pnpm >/dev/null 2>&1; then
  corepack enable
fi

(cd "$root" && pnpm install)

if [ "$torch" -eq 1 ]; then
  (cd "$root/pipeline" && uv sync --all-groups)
else
  (cd "$root/pipeline" && uv sync --all-groups --no-group speech --no-group omnivoice)
fi

echo "setup-cloud: done. Docker (for pnpm test:visual:docker) is not set up here; start dockerd yourself."
