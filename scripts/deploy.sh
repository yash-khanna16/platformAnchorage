#!/usr/bin/env bash
#
# Puts this version of the website live, safely. The first time it only starts the website beside
# everything else: nobody sees it before scripts/front-door.sh opens the web address for it.
#
#   bash scripts/deploy.sh         build it, test it, then swap it for the version before
#   bash scripts/deploy.sh undo    go back to the version that was live before
#
# The live version is not touched until the new one has passed its checks, and it comes back by
# itself if anything goes wrong after the swap.

set -uo pipefail
trap '' HUP                                  # keep going if the browser tab closes

NAME="${NAME:-platformAnchorageWebsite}"     # the website's container
SERVER="${SERVER:-platformAnchorageBackend}" # the server with the bookings, for the first start
PORT="${PORT:-3002}"                         # for the first start; only this machine can reach it
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"
IMAGE="anchorage-website:$STAMP"
TRIAL="${NAME}_trial"
BEFORE="${NAME}_before_$STAMP"
BUILD_LOG="/tmp/anchorage-website-build-$STAMP.log"
SWAPPING=no

if docker info >/dev/null 2>&1; then D=(docker); else D=(sudo docker); fi

say()     { printf '\n%s\n' "$*"; }
give_up() { printf '\nSTOPPED: %s\nNothing was changed for anybody.\n' "$*"; exit 1; }
about()   { "${D[@]}" inspect -f "$2" "$1" 2>/dev/null; }
there()   { [ -n "$(about "$1" '{{.Id}}')" ]; }

is_up() {   # waits up to half a minute for the website inside a container to answer
  for _ in $(seq 1 30); do
    "${D[@]}" exec "$1" node -e 'require("http").get("http://localhost:3000/health",r=>process.exit(r.statusCode===200?0:1)).on("error",()=>process.exit(1))' >/dev/null 2>&1 && return 0
    sleep 1
  done
  return 1
}
passes_checks() { "${D[@]}" exec "$1" node scripts/smoke-website.mjs http://localhost:3000; }

# It gets one processor and little memory, so that it can never slow down or crowd out the
# hotel's own apps on this machine. If it runs out, it starts again by itself.
start() {   # name, then what docker needs besides
  local name="$1"; shift
  "${D[@]}" run -d --name "$name" --memory 400m --memory-swap 400m --cpus 1 -e "API_URL=$API_URL" \
    --log-opt max-size=20m --log-opt max-file=5 "$@" "$IMAGE" >/dev/null
}

put_back() {
  SWAPPING=no
  if [ "$FIRST" = yes ]; then
    "${D[@]}" rm -f "$NAME" >/dev/null 2>&1
    say "Something went wrong, so I took the website away again. Nobody has seen it."; return
  fi
  say "Something went wrong, so I am putting the old version back..."
  if there "$BEFORE"; then   # otherwise the old one still has its name
    "${D[@]}" rm -f "$NAME" >/dev/null 2>&1
    "${D[@]}" rename "$BEFORE" "$NAME" >/dev/null 2>&1
  fi
  "${D[@]}" update --restart=always "$NAME" >/dev/null 2>&1
  for _ in 1 2 3 4 5; do "${D[@]}" start "$NAME" >/dev/null 2>&1 && break; sleep 2; done   # its port may still be taken for a moment
  if is_up "$NAME"; then say "The old version is live again."; else say "PROBLEM: the old version did not start. Run: ${D[*]} logs --tail 50 $NAME"; fi
}
tidy() {
  [ "$SWAPPING" = yes ] && put_back
  "${D[@]}" rm -f "$TRIAL" >/dev/null 2>&1
}
trap tidy EXIT
trap 'exit 130' INT TERM

there "$NAME" && FIRST=no || FIRST=yes

if [ "${1:-}" = undo ]; then
  BEFORE="$("${D[@]}" ps -a --format '{{.Names}}' | grep "^${NAME}_before_" | sort | tail -1)"
  [ -n "$BEFORE" ] || give_up "there is no earlier version of the website. To take the website off the web address: bash $HERE/scripts/front-door.sh close"
  say "Going back to $BEFORE..."
  "${D[@]}" stop -t 5 "$NAME" >/dev/null
  "${D[@]}" update --restart=no "$NAME" >/dev/null
  "${D[@]}" rename "$NAME" "${NAME}_undone_$STAMP"
  "${D[@]}" rename "$BEFORE" "$NAME"
  "${D[@]}" update --restart=always "$NAME" >/dev/null
  "${D[@]}" start "$NAME" >/dev/null
  is_up "$NAME" && say "DONE. The earlier version is live again." && exit 0
  say "PROBLEM: it did not start. Run: ${D[*]} logs --tail 50 $NAME"; exit 1
fi

# ---- 1. Is it safe to start? -------------------------------------------------
say "1 of 4  Checking the machine..."
[ "$FIRST" = yes ] || [ "$(about "$NAME" '{{.State.Running}}')" = true ] || give_up "the container $NAME is there but does not run. Look at: ${D[*]} logs --tail 50 $NAME"
[ "$(df -Pm / | awk 'NR==2{print $4}')" -ge "${DISK_NEEDED:-3000}" ] || give_up "less than 3 GB of disk is free."
free_memory="$(awk '/^(MemAvailable|SwapFree):/{sum += $2} END{print int(sum / 1024)}' /proc/meminfo)"
[ "$free_memory" -ge "${MEMORY_NEEDED:-1000}" ] || give_up "only $free_memory MB of memory is free, and this needs 1000 MB."
if [ "$FIRST" = yes ]; then
  # Straight to the server on this machine. Through its web address all guests would look like one.
  GATEWAY="$("${D[@]}" network inspect bridge -f '{{(index .IPAM.Config 0).Gateway}}' 2>/dev/null)"
  SERVER_PORT="$(about "$SERVER" '{{range $p, $b := .HostConfig.PortBindings}}{{range $b}}{{.HostPort}}{{end}}{{end}}')"
  [ -n "$GATEWAY" ] && [ -n "$SERVER_PORT" ] || give_up "I could not find the server with the bookings ($SERVER)."
  API_URL="${API_URL:-http://$GATEWAY:$SERVER_PORT}"
  if curl -s -m 5 -o /dev/null "http://127.0.0.1:$PORT/"; then give_up "something else already answers on port $PORT."; fi
  WHERE="127.0.0.1:$PORT:3000"
  echo "        OK. First start, port $PORT, bookings from $API_URL."
else
  API_URL="$(about "$NAME" '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^API_URL=//p')"
  WHERE="$(about "$NAME" '{{range $p, $b := .HostConfig.PortBindings}}{{range $b}}{{.HostIp}}:{{.HostPort}}{{end}}{{end}}'):3000"
  [ -n "$API_URL" ] && [[ "$WHERE" =~ ^[0-9.]+:[0-9]+:3000$ ]] || give_up "I could not read the settings of the live website."
  PORT="$(cut -d: -f2 <<< "$WHERE")"
  echo "        OK. Settings copied, port $PORT."
fi

# ---- 2. Build ----------------------------------------------------------------
say "2 of 4  Building the new version. This takes about a minute..."
"${D[@]}" build -t "$IMAGE" "$HERE" > "$BUILD_LOG" 2>&1 || { tail -15 "$BUILD_LOG"; give_up "the build failed."; }
echo "        OK."

# ---- 3. Test it before anybody sees it ---------------------------------------
say "3 of 4  Testing the new version..."
"${D[@]}" rm -f "$TRIAL" >/dev/null 2>&1
start "$TRIAL" || give_up "the new version did not start."
is_up "$TRIAL" || { "${D[@]}" logs --tail 15 "$TRIAL"; give_up "the new version did not answer."; }
passes_checks "$TRIAL" || give_up "the new version did not pass its checks."
"${D[@]}" rm -f "$TRIAL" >/dev/null

# ---- 4. Swap -----------------------------------------------------------------
[ "$FIRST" = yes ] && say "4 of 4  Starting it..." || say "4 of 4  Swapping it in. The website pauses for a second or two..."
SWAPPING=yes
if [ "$FIRST" = no ]; then
  "${D[@]}" stop -t 5 "$NAME" >/dev/null || exit 1
  "${D[@]}" rename "$NAME" "$BEFORE" || exit 1
  "${D[@]}" update --restart=no "$BEFORE" >/dev/null || exit 1
fi
start "$NAME" --restart always -p "$WHERE" || exit 1
is_up "$NAME" || { "${D[@]}" logs --tail 15 "$NAME"; exit 1; }
passes_checks "$NAME" || exit 1
curl -fsS -m 10 -o /dev/null "http://127.0.0.1:$PORT/health" || exit 1
SWAPPING=no

if [ "$FIRST" = yes ]; then
  say "DONE. The website runs, but only on this machine."
  echo "To open the web address for it:  bash $HERE/scripts/front-door.sh open"
else
  say "DONE. The new version is live."
  echo "If anything looks wrong, go back with:  bash $HERE/scripts/deploy.sh undo"
fi
