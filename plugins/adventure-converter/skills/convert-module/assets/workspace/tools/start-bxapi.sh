#!/usr/bin/env bash
# Start a bxapi server that this run owns, in anonymous local mode with a database of its own.
#
# Usage: tools/start-bxapi.sh [port]
#        tools/start-bxapi.sh --stop [port]
#
# The server runs from $BXAPI_DIR when that is set. Otherwise the script clones
# https://github.com/mmacy/bxapi at the tag $BXAPI_TAG (default v0.10.0 with osrlib 2.18.0, the version this toolkit was
# tested with) into .build/bxapi and runs that. It needs git and uv (https://docs.astral.sh/uv/).
#
# The port is the argument, then $BXAPI_PORT, then 8651. The script refuses a port that something
# already listens on. It keeps the database in .build/bxapi-<port>.db and the log in
# .build/bxapi-<port>.log, with the rate limit and the storage limit off, because a check creates
# hundreds of games. It prints the server's process ID and writes it to .build/bxapi-<port>.pid,
# and it records the server's address in workspace.json as bxapi_url when none is recorded.
#
# --stop stops the server this script started on that port, and nothing else. Never stop a server
# you didn't start.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$ROOT/.build"

if [ "${1:-}" = "--help" ] || [ "${1:-}" = "-h" ]; then
  sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'
  exit 0
fi

STOP=0
if [ "${1:-}" = "--stop" ]; then
  STOP=1
  shift
fi
PORT="${1:-${BXAPI_PORT:-8651}}"
case "$PORT" in
  '' | *[!0-9]*)
    echo "error: the port must be a number, and \"$PORT\" is not. Usage: tools/start-bxapi.sh [port]" >&2
    exit 1
    ;;
esac
PIDFILE="$BUILD/bxapi-$PORT.pid"
LOG="$BUILD/bxapi-$PORT.log"
URL="http://127.0.0.1:$PORT"

listening() {
  (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null
}

if [ "$STOP" -eq 1 ]; then
  if [ ! -f "$PIDFILE" ]; then
    echo "error: $PIDFILE doesn't exist, so this script started no server on port $PORT. It stops only a server it started." >&2
    exit 1
  fi
  PID="$(cat "$PIDFILE")"
  if kill -0 "$PID" 2>/dev/null; then
    kill "$PID"
    echo "Stopped the bxapi server on port $PORT (process $PID)."
  else
    echo "The bxapi server on port $PORT (process $PID) was not running."
  fi
  rm -f "$PIDFILE"
  exit 0
fi

if listening; then
  echo "error: something already listens on port $PORT. If it is a bxapi server you may use, set BXAPI_URL=$URL and don't start another. Otherwise choose a free port: tools/start-bxapi.sh <port>." >&2
  exit 1
fi
if ! command -v uv >/dev/null 2>&1; then
  echo "error: uv is not installed, and bxapi runs with \`uv run bxapi\`. Install it: \`curl -LsSf https://astral.sh/uv/install.sh | sh\`, or \`brew install uv\` on macOS. See https://docs.astral.sh/uv/." >&2
  exit 1
fi

mkdir -p "$BUILD"
if [ -n "${BXAPI_DIR:-}" ]; then
  DIR="$BXAPI_DIR"
  if [ ! -f "$DIR/pyproject.toml" ]; then
    echo "error: BXAPI_DIR is $DIR, and that directory has no pyproject.toml. Point it at a checkout of https://github.com/mmacy/bxapi, or unset it to let this script clone one." >&2
    exit 1
  fi
else
  TAG="${BXAPI_TAG:-v0.10.0}"
  DIR="$BUILD/bxapi"
  if [ ! -d "$DIR/.git" ]; then
    if ! command -v git >/dev/null 2>&1; then
      echo "error: git is not installed, and the script needs it to clone bxapi. Install git, or set BXAPI_DIR to a checkout of bxapi." >&2
      exit 1
    fi
    echo "Cloning bxapi $TAG into $DIR."
    if ! git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$TAG" https://github.com/mmacy/bxapi "$DIR" 2>"$BUILD/bxapi-clone.log"; then
      echo "error: cloning bxapi $TAG failed. The end of $BUILD/bxapi-clone.log:" >&2
      tail -n 5 "$BUILD/bxapi-clone.log" >&2
      echo "Check the network and that the tag exists (https://github.com/mmacy/bxapi/tags), or set BXAPI_DIR to a checkout you already have." >&2
      exit 1
    fi
  else
    HAVE="$(git -C "$DIR" describe --tags --always 2>/dev/null || echo unknown)"
    if [ "$HAVE" != "$TAG" ]; then
      echo "note: $DIR holds bxapi $HAVE, and BXAPI_TAG asks for $TAG. Delete $DIR to clone $TAG."
    fi
  fi
fi

echo "Starting bxapi from $DIR on port $PORT. The first start builds its environment, which can take a minute."
(
  cd "$DIR"
  BXAPI_PORT="$PORT" \
    BXAPI_DATABASE="${BXAPI_DATABASE:-$BUILD/bxapi-$PORT.db}" \
    BXAPI_ALLOW_ANONYMOUS=true \
    BXAPI_RATE_LIMIT_PER_MINUTE=0 \
    BXAPI_MAX_CLIENT_BYTES="${BXAPI_MAX_CLIENT_BYTES:-0}" \
    nohup uv run bxapi >"$LOG" 2>&1 &
  echo $! >"$PIDFILE"
)
LAUNCHER="$(cat "$PIDFILE")"

for _ in $(seq 1 180); do
  if listening; then
    break
  fi
  if ! kill -0 "$LAUNCHER" 2>/dev/null; then
    echo "error: bxapi stopped before it listened on port $PORT. The end of its log, $LOG:" >&2
    tail -n 20 "$LOG" >&2
    rm -f "$PIDFILE"
    exit 1
  fi
  sleep 1
done
if ! listening; then
  echo "error: bxapi did not listen on port $PORT within 3 minutes. Its log is $LOG. The process $LAUNCHER is still running: stop it with \`kill $LAUNCHER\`." >&2
  exit 1
fi

# The process that listens can be a child of the one that was launched. Record the listener, so
# that stopping it stops the server.
PID="$LAUNCHER"
if command -v lsof >/dev/null 2>&1; then
  LISTENER="$(lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t 2>/dev/null | head -n 1 || true)"
  if [ -n "$LISTENER" ]; then
    PID="$LISTENER"
  fi
fi
echo "$PID" >"$PIDFILE"

VERSIONS="$(curl -fsS "$URL/v1/meta" 2>/dev/null | sed -n 's/.*"api_version":"\([^"]*\)".*"engine_version":"\([^"]*\)".*/bxapi \1, engine \2/p' || true)"
echo "bxapi is running at $URL${VERSIONS:+ ($VERSIONS)}."
echo "Process ID: $PID"
# Record the server in workspace.json, so that every tool uses it with no export. An address that
# is already recorded is left alone.
RECORD="$(node -e '
const fs = require("fs");
const file = process.argv[1] + "/workspace.json";
if (!fs.existsSync(file)) { console.log("none"); process.exit(0); }
const data = JSON.parse(fs.readFileSync(file, "utf8"));
if (data.bxapi_url && data.bxapi_url !== process.argv[2]) { console.log("kept " + data.bxapi_url); process.exit(0); }
data.bxapi_url = process.argv[2];
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log("recorded");
' "$ROOT" "$URL" 2>/dev/null || echo none)"
case "$RECORD" in
  recorded) echo "Recorded in workspace.json as bxapi_url, so the tools use it." ;;
  kept\ *) echo "workspace.json already records ${RECORD#kept } as bxapi_url, and it was left alone. To use this server, change it, or export BXAPI_URL=$URL." ;;
  *) echo "Use it:  export BXAPI_URL=$URL" ;;
esac
echo "Stop it: tools/start-bxapi.sh --stop $PORT"
