#!/usr/bin/env bash
# Start an investigation session in Claude Code.
#
# Runs `claude` with the investigation methodology as its system prompt and the
# read-only sec_tools MCP server as its only source of tools. Built-in tools (shell,
# file, web) are turned off, and other MCP servers you have configured are not loaded.
# Nothing is installed: this changes only the session it starts.
#
# Usage (after `npm run build`):
#   ./adapters/claude-code/start.sh                       # bundled sample incident
#   ./adapters/claude-code/start.sh --bundle DIR          # your own exported logs
#
# Say which evidence belongs to the case. Both options can be repeated:
#   --scope TYPE:ID                  # evidence from here belongs, e.g. account:111122223333
#   --accept-unknown-scope SOURCE    # accept a source that names no scope, e.g. s3Access
#
# Arguments after `--` are passed to `claude`, for example: -- --model opus

set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ADAPTER_DIR="${REPO_ROOT}/adapters/claude-code"

usage() { sed -n '9,17p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; }
need_value() { [[ $# -ge 2 && -n "$2" ]] || { echo "$1 needs a value." >&2; exit 2; }; }

BUNDLE=""
SCOPES=""
ACCEPTED=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --bundle) need_value "$@"; BUNDLE="$2"; shift 2 ;;
    --scope) need_value "$@"; SCOPES="${SCOPES:+${SCOPES},}$2"; shift 2 ;;
    --accept-unknown-scope) need_value "$@"; ACCEPTED="${ACCEPTED:+${ACCEPTED},}$2"; shift 2 ;;
    --aws|--region|--profile)
      echo "$1: live AWS access was removed. To investigate exported AWS logs, use --bundle DIR." >&2
      exit 2 ;;
    -h|--help) usage; exit 0 ;;
    --) shift; break ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if ! command -v claude >/dev/null 2>&1; then
  echo "Claude Code ('claude') not found on PATH. See https://code.claude.com/docs/en/setup" >&2
  exit 1
fi
if [[ ! -f "${REPO_ROOT}/dist/tools/src/index.js" ]]; then
  echo "Tool server not built. Run 'npm install && npm run build' in ${REPO_ROOT} first." >&2
  exit 1
fi

# The MCP server inherits these from the claude process.
export SEC_TOOLS_LAUNCHER="${REPO_ROOT}/bin/sec-tools-server.sh"
export SEC_BACKEND="local"
BUNDLE="${BUNDLE:-${REPO_ROOT}/evidence/sample-incident}"
# A link to nothing is a manifest too: the server says what is wrong with it.
MANIFEST=""
if [[ -e "${BUNDLE}/bundle-manifest.json" || -L "${BUNDLE}/bundle-manifest.json" ]]; then MANIFEST="yes"; fi
if [[ -z "$MANIFEST" && ! -f "${BUNDLE}/cloudtrail-mgmt.jsonl" ]]; then
  echo "No bundle-manifest.json and no cloudtrail-mgmt.jsonl in ${BUNDLE}." >&2
  exit 1
fi
SEC_BUNDLE="$(cd "$BUNDLE" && pwd)"
export SEC_BUNDLE
echo "Backend: offline bundle (${SEC_BUNDLE})" >&2

# An option replaces the setting from the environment.
if [[ -n "$SCOPES" ]]; then export SEC_SCOPES="$SCOPES"; fi
if [[ -n "$ACCEPTED" ]]; then export SEC_ACCEPT_UNKNOWN_SCOPE="$ACCEPTED"; fi

# Let the server read these settings and the manifest once, without a client, so that a typing
# error shows here and not only as a tool server that failed to connect.
if [[ -n "${MANIFEST}${SEC_SCOPES:-}${SEC_ACCEPT_UNKNOWN_SCOPE:-}" ]]; then
  if ! PROBLEM="$("$SEC_TOOLS_LAUNCHER" </dev/null 2>&1)"; then
    echo "$PROBLEM" >&2
    exit 1
  fi
fi

# Every tool that the agent may use without asking. The names are those that the server
# registers, and `npm test` fails when they differ. No pattern: it would also approve a tool
# that is added later.
ALLOWED_TOOLS=(
  mcp__sec_tools__list_sources
  mcp__sec_tools__evidence_search
  mcp__sec_tools__evidence_aggregate
  mcp__sec_tools__inventory_search
  mcp__sec_tools__list_findings
  mcp__sec_tools__dns_search
  mcp__sec_tools__network_search
  mcp__sec_tools__data_access_search
  mcp__sec_tools__get_original
  mcp__sec_tools__catalog_lookup
)

# Keep this repository's own development setup out of the investigation. AGENTS.md and
# CLAUDE.md are both for people developing this project, and .claude/settings.json adds
# development hooks.
cd "$REPO_ROOT"
exec claude \
  --system-prompt-file "${ADAPTER_DIR}/prompt.md" \
  --tools "" \
  --strict-mcp-config --mcp-config "${ADAPTER_DIR}/mcp.json" \
  --allowedTools "$(IFS=,; echo "${ALLOWED_TOOLS[*]}")" \
  --setting-sources user \
  --settings "{\"claudeMdExcludes\":[\"**/AGENTS.md\",\"${REPO_ROOT}/CLAUDE.md\"]}" \
  "$@"
