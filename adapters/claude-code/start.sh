#!/usr/bin/env bash
# Start an investigation session in Claude Code.
#
# Runs `claude` with the investigation methodology as its system prompt and the
# read-only sec_tools MCP server as its only source of tools. Built-in tools (shell,
# file, web) are turned off, and other MCP servers you have configured are not loaded.
# Nothing is installed: this changes only the session it starts.
#
# Usage (after `npm run build`):
#   ./adapters/claude-code/start.sh                       # bundled sample, no AWS
#   ./adapters/claude-code/start.sh --bundle DIR          # your own exported logs
#   ./adapters/claude-code/start.sh --aws \
#       [--region us-east-1] [--profile NAME]             # live, read-only AWS
#
# Arguments after `--` are passed to `claude`, for example: -- --model opus
#
# Credentials are resolved by the AWS SDK credential chain at runtime. This script
# never reads or writes them.

set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ADAPTER_DIR="${REPO_ROOT}/adapters/claude-code"

usage() { sed -n '9,15p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; }
need_value() { [[ $# -ge 2 && -n "$2" ]] || { echo "$1 needs a value." >&2; exit 2; }; }

BACKEND="local"
BUNDLE=""
REGION=""
PROFILE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --aws) BACKEND="aws"; shift ;;
    --bundle) need_value "$@"; BUNDLE="$2"; shift 2 ;;
    --region) need_value "$@"; REGION="$2"; shift 2 ;;
    --profile) need_value "$@"; PROFILE="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    --) shift; break ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [[ "$BACKEND" == "aws" && -n "$BUNDLE" ]]; then
  echo "Use either --aws or --bundle, not both." >&2
  exit 2
fi
if [[ "$BACKEND" == "local" && -n "${REGION}${PROFILE}" ]]; then
  echo "--region and --profile only apply with --aws." >&2
  exit 2
fi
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
export SEC_BACKEND="$BACKEND"
if [[ "$BACKEND" == "aws" ]]; then
  unset SEC_BUNDLE
  export AWS_REGION="${REGION:-${AWS_REGION:-us-east-1}}"
  if [[ -n "$PROFILE" ]]; then export AWS_PROFILE="$PROFILE"; fi
  echo "Backend: live AWS (region ${AWS_REGION}, profile ${AWS_PROFILE:-from credential chain})" >&2
else
  BUNDLE="${BUNDLE:-${REPO_ROOT}/evidence/sample-incident}"
  if [[ ! -f "${BUNDLE}/cloudtrail-mgmt.jsonl" ]]; then
    echo "No cloudtrail-mgmt.jsonl in ${BUNDLE}." >&2
    exit 1
  fi
  SEC_BUNDLE="$(cd "$BUNDLE" && pwd)"
  export SEC_BUNDLE
  echo "Backend: offline bundle (${SEC_BUNDLE})" >&2
fi

# Keep this repository's own development setup out of the investigation. AGENTS.md
# carries the same methodology with Codex-specific instructions, CLAUDE.md is for
# people developing this project, and .claude/settings.json adds development hooks.
cd "$REPO_ROOT"
exec claude \
  --system-prompt-file "${ADAPTER_DIR}/prompt.md" \
  --tools "" \
  --strict-mcp-config --mcp-config "${ADAPTER_DIR}/mcp.json" \
  --allowedTools "mcp__sec_tools__*" \
  --setting-sources user \
  --settings "{\"claudeMdExcludes\":[\"**/AGENTS.md\",\"${REPO_ROOT}/CLAUDE.md\"]}" \
  "$@"
