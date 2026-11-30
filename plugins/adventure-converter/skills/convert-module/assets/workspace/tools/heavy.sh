#!/usr/bin/env bash
# Run a long command under a machine-wide lock, so that two long runs don't starve each other.
#
# Usage: tools/heavy.sh <command ...>
#   tools/heavy.sh node tools/check.mjs .build/example.json --no-maps
#
# Every run on the machine that uses this script takes the same lock file, and a second run waits
# until the first has finished. The lock is /tmp/osr-heavy-tests.lock, or $HEAVY_LOCK when that is
# set. The script uses lockf on macOS and the BSDs and flock on Linux. The command's exit status is
# the script's exit status.
set -euo pipefail

if [ "$#" -eq 0 ] || [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
  [ "$#" -eq 0 ] && exit 1
  exit 0
fi

LOCK="${HEAVY_LOCK:-/tmp/osr-heavy-tests.lock}"

if command -v lockf >/dev/null 2>&1; then
  if ! lockf -k -s -t 0 "$LOCK" true 2>/dev/null; then
    echo "heavy.sh: another long run holds $LOCK. Waiting for it to finish." >&2
  fi
  exec lockf -k "$LOCK" "$@"
elif command -v flock >/dev/null 2>&1; then
  if ! flock -n "$LOCK" true 2>/dev/null; then
    echo "heavy.sh: another long run holds $LOCK. Waiting for it to finish." >&2
  fi
  exec flock "$LOCK" "$@"
else
  echo "heavy.sh: neither lockf nor flock is installed, so the command runs without the lock. On Linux, install util-linux for flock." >&2
  exec "$@"
fi
