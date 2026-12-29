#!/usr/bin/env bash
# Launcher for the sec-tools MCP server. Use it as the MCP server `command` in any
# host (Claude Code or another MCP client) instead of a bare `node`.
#
# Many hosts start MCP servers with a reduced environment. Desktop apps on macOS
# get a minimal PATH that excludes Homebrew, nvm, and Volta, and some hosts omit
# HOME entirely. This script restores HOME, finds a supported `node` (version 22 or
# later), and then execs the built tool server.
#
# The settings (SEC_BACKEND, SEC_BUNDLE, and the optional SEC_SCOPES and
# SEC_ACCEPT_UNKNOWN_SCOPE) are passed through from the host's MCP server env block.

set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVER="${REPO_ROOT}/dist/tools/src/index.js"

if [[ ! -f "$SERVER" ]]; then
  echo "[sec-tools] built server not found at $SERVER — run 'npm run build'." >&2
  exit 1
fi

# Print the home folder of the account named $1, or nothing. The name comes from the
# environment, so it is only ever passed on as data. The lookup commands would read a
# leading "-" as an option and a number as a user ID, so those are not looked up.
account_home() {
  local record=""
  if [[ "$1" != -* && "$1" == *[!0-9+[:space:]-]* ]]; then
    # macOS has no getent of its own. Its id prints the same record with more fields.
    record="$(getent passwd "$1" 2>/dev/null || /usr/bin/id -P "$1" 2>/dev/null || true)"
  fi
  # The folder is the second field from the end. Counting from the start would go
  # wrong when the account's full name contains a colon.
  record="${record%:*}"
  printf '%s\n' "${record##*:}"
}

# Some MCP hosts spawn the server subprocess with a stripped
# environment that omits HOME. Without HOME, the search below cannot find a node
# installed in the home folder (nvm, Volta, asdf). Resolve HOME ourselves so the
# server is self-sufficient regardless of how the host launches it.
if [[ -z "${HOME:-}" || ! -d "${HOME:-/nonexistent}" ]]; then
  RESOLVED_HOME="$(account_home "${USER:-}")"
  if [[ -n "$RESOLVED_HOME" && -d "$RESOLVED_HOME" ]]; then
    export HOME="$RESOLVED_HOME"
    echo "[sec-tools] HOME was unset; resolved to $HOME" >&2
  else
    echo "[sec-tools] warning: HOME is unset and could not be resolved; a node installed in the home folder will not be found." >&2
  fi
fi

# Find a node that meets the minimum supported version. Checks PATH first, then
# common install locations (Homebrew, nvm, Volta, asdf), and skips any node that is
# too old, so an older default node on PATH does not shadow a supported one.
MIN_NODE_MAJOR=22

node_major() {
  "$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0
}

find_node() {
  local c n candidates=()
  command -v node >/dev/null 2>&1 && candidates+=("$(command -v node)")
  candidates+=(
    /opt/homebrew/bin/node
    /usr/local/bin/node
    /opt/homebrew/opt/node@26/bin/node
    /opt/homebrew/opt/node@24/bin/node
    /opt/homebrew/opt/node@22/bin/node
    /usr/local/opt/node@26/bin/node
    /usr/local/opt/node@24/bin/node
    /usr/local/opt/node@22/bin/node
  )
  if [[ -n "${HOME:-}" ]]; then
    candidates+=("$HOME/.volta/bin/node" "$HOME/.asdf/shims/node")
  fi
  # nvm: installed versions, newest first
  if [[ -n "${HOME:-}" && -d "$HOME/.nvm/versions/node" ]]; then
    while IFS= read -r n; do
      candidates+=("$HOME/.nvm/versions/node/$n/bin/node")
    done < <(ls -1 "$HOME/.nvm/versions/node" 2>/dev/null | sort -rV)
  fi
  for c in "${candidates[@]}"; do
    if [[ -x "$c" ]] && (( $(node_major "$c") >= MIN_NODE_MAJOR )); then
      echo "$c"
      return 0
    fi
  done
  return 1
}

NODE_BIN="$(find_node || true)"
if [[ -z "${NODE_BIN:-}" ]]; then
  echo "[sec-tools] could not find Node ${MIN_NODE_MAJOR} or later. Install Node ${MIN_NODE_MAJOR}+ or add it to PATH." >&2
  exit 1
fi

exec "$NODE_BIN" "$SERVER"
