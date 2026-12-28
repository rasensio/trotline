#!/usr/bin/env bash
# Entry point of the demo image. Usage: tour | investigate | server
set -euo pipefail
cd /app
BUNDLE="${SEC_BUNDLE:-/app/evidence/demo-incident}"
MODE="${1:-tour}"
[[ $# -gt 0 ]] && shift

case "$MODE" in
  tour)
    exec node demo/tour.mjs "$@" ;;
  server)
    export SEC_BACKEND="${SEC_BACKEND:-local}" SEC_BUNDLE="$BUNDLE"
    exec node dist/tools/src/index.js ;;
  investigate)
    if ! command -v claude >/dev/null 2>&1; then
      echo "This image has no Claude Code. Use: docker compose run --rm --build investigate" >&2
      exit 1
    fi
    if [[ $# -eq 0 && "$BUNDLE" == "/app/evidence/demo-incident" ]]; then
      set -- "GuardDuty reported that EC2 instance i-0demo00000000001 looked up a cryptocurrency domain. Account in scope: 444455556666. I accept the S3 access logs and the account state snapshot, which name no account. Time window: 2026-11-16T00:00:00Z to 2026-11-18T00:00:00Z. Please investigate."
    fi
    exec ./adapters/claude-code/start.sh --bundle "$BUNDLE" -- "$@" ;;
  *)
    echo "Unknown command: $MODE. Use tour, investigate or server." >&2
    exit 2 ;;
esac
