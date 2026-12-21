#!/bin/bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
axe=$(command -v axe || true)
if [ -z "$axe" ]; then
  axe=$(find "$HOME/.npm/_npx" -path '*xcodebuildmcp/bundled/axe' -type f 2>/dev/null | head -1)
fi
if [ -z "$axe" ]; then
  echo "AXe not found: install it (brew install cameroncooke/axe/axe) or run any XcodeBuildMCP tool once so npx caches its bundled copy" >&2
  exit 1
fi
exec "$axe" "$@" --udid "$("$here/sim-udid.sh")"
