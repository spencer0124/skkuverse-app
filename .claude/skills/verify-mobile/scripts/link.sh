#!/bin/bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
perl -e 'alarm 30; exec @ARGV' xcrun simctl openurl "$("$here/sim-udid.sh")" "${1:?deep link}"
