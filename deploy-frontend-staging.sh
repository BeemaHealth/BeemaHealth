#!/usr/bin/env bash
# Build the static frontend (staging mode) and publish ONLY the built output to
# the separate BeemaHealth/beemahealth-staging repo (GitHub Pages, main branch,
# custom domain staging.beemahealth.com). Source code never leaves this repo.
#
# Staging is noindex'd per page (meta robots), not blocked in robots.txt:
# Google can only honor a noindex tag on pages it is allowed to crawl.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

STAGING_REPO_URL="${STAGING_REPO_URL:-https://github.com/BeemaHealth/beemahealth-staging.git}"
STAGING_DOMAIN="staging.beemahealth.com"

if ! command -v git >/dev/null 2>&1; then
  echo "error: git is required" >&2
  exit 1
fi

if [[ -f .env.staging ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.staging
  set +a
  echo "Loaded .env.staging"
else
  echo "warning: .env.staging not found - using defaults" >&2
fi

# Staging traffic must never reach production analytics or ad accounts.
for var in VITE_META_PIXEL_ID VITE_GTM_CONTAINER_ID VITE_GOOGLE_ADS_ID VITE_GOOGLE_ADS_CONVERSION_LABEL VITE_GA_MEASUREMENT_ID; do
  if [[ -n "${!var:-}" ]]; then
    echo "error: $var is set for staging - remove it from .env.staging so staging visits are not tracked" >&2
    exit 1
  fi
done

# The CRO Lab sets SKIP_INSTALL=1: `npm ci` wipes node_modules, which would
# break the running dev server and the lab itself.
if [[ "${SKIP_INSTALL:-}" == "1" ]]; then
  echo "Skipping npm ci (SKIP_INSTALL=1)"
else
  echo "Installing dependencies..."
  npm ci
fi

echo "Building static site (staging)..."
npm run build:staging

CLIENT_DIST="$ROOT/dist/client"
export STAGING_PR_NUMBER="${STAGING_PR_NUMBER:-0}"
export STAGING_SOURCE_SHA="${STAGING_SOURCE_SHA:-$(git rev-parse HEAD)}"
python3 scripts/prepare-staging-artifact.py "$CLIENT_DIST" \
  --pr "$STAGING_PR_NUMBER" --sha "$STAGING_SOURCE_SHA" --run-id "${GITHUB_RUN_ID:-local}"

echo "Publishing to $STAGING_REPO_URL (main)..."
bash scripts/publish-staging-artifact.sh "$CLIENT_DIST"

echo ""
echo "Done. Pages updates in 1-3 minutes."
echo "  https://$STAGING_DOMAIN"
echo "  https://beemahealth.github.io/beemahealth-staging/ (until DNS/custom domain is live)"
