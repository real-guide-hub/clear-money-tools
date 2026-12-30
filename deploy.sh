#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

GUARD_SCRIPT="${PRIVACY_GUARD_SCRIPT:-$(cd "$SCRIPT_DIR/.." && pwd)/_shared_infra/secret_privacy_guard.py}"
if [ ! -f "$GUARD_SCRIPT" ]; then
  echo "ERROR: Privacy guard script not found at $GUARD_SCRIPT" >&2
  exit 1
fi

python3 "$GUARD_SCRIPT" --mode publish-web --path "$SCRIPT_DIR"

COMMIT_MSG="${1:-Update Clear Money Tools}"

if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -m "$COMMIT_MSG"
fi

git push -u origin main

LIVE_URL="https://real-guide-hub.github.io/clear-money-tools/"
HTTP_CODE="$(curl -s -o /dev/null -w "%{http_code}" "$LIVE_URL" || true)"
echo "OK: Deployed to GitHub Pages ($LIVE_URL, HTTP $HTTP_CODE)"
