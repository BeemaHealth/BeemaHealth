#!/bin/bash
# Register the current working tree for a combined staging build. Do not publish directly.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git -C "$ROOT" fetch --no-tags origin refs/heads/main
git -C "$ROOT" show FETCH_HEAD:scripts/register-staging-input.py > "$TMP/register.py"
python3 "$TMP/register.py" --repo "$ROOT" --name manual/matt "$@"
echo "Registered manual staging snapshot. Shared GitHub workflow will build all pending changes."
# Dispatch on trusted main, not the developer branch.
gh workflow run pr-staging.yml --repo BeemaHealth/BeemaHealth --ref main || echo "Dispatch unavailable; scheduled reconciliation will pick up the snapshot."
