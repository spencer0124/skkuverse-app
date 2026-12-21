#!/bin/bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
dir=${1:?evidence directory}; name=${2:?file name without extension}
mkdir -p "$dir"
xcrun simctl io "$("$here/sim-udid.sh")" screenshot --type=png "$dir/$name.png" >/dev/null 2>&1
echo "$dir/$name.png"
