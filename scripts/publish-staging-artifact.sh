#!/usr/bin/env bash
# Publish prepared static output with an ordinary fast-forward push. The
# repository's existing GitHub Pages branch, domain and history are retained.
set -euo pipefail

ARTIFACT="${1:?pass the prepared artifact directory}"
STAGING_REPO_URL="${STAGING_REPO_URL:-https://github.com/BeemaHealth/beemahealth-staging.git}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git clone --quiet --depth=1 --branch main "$STAGING_REPO_URL" "$WORK/repo"
find "$WORK/repo" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf -- {} +
cp -R "$ARTIFACT"/. "$WORK/repo"/
git -C "$WORK/repo" add -A
git -C "$WORK/repo" -c user.name='Beema Staging Bot' -c user.email='actions@users.noreply.github.com' \
  commit --quiet --allow-empty -m "Deploy staging PR #${STAGING_PR_NUMBER:?} ${STAGING_SOURCE_SHA:?}"
git -C "$WORK/repo" push --quiet origin HEAD:main
