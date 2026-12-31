#!/usr/bin/env bash
#
# Opens the web address for the website, or closes it again. The staff app keeps everything under
# /admin, so nothing changes for staff who go there.
#
#   bash scripts/front-door.sh open    https://<address>/ shows the website
#   bash scripts/front-door.sh close   everything as it was before
#   bash scripts/front-door.sh check   says what is shown now, and changes nothing
#
# In the web server's own settings it adds one line to two addresses. Everything else stands in
# files of its own. The settings are copied first and tested before they count. If the staff app,
# the server or any other address doesn't answer as before, they are put back by themselves.
# Closing needs nothing but the web server: it also works when the website is broken or gone.

set -uo pipefail
trap '' HUP                                  # keep going if the browser tab closes

NAME="${NAME:-platformAnchorageWebsite}"     # the website's container
SERVER="${SERVER:-platformAnchorageBackend}" # the server with the bookings
NGINX=/etc/nginx
OWN=$NGINX/website                           # the website's own files
LIMITS=$NGINX/conf.d/01-website.conf
KEPT="/var/backups/nginx-before-website-$(date +%Y%m%d-%H%M%S)"
CHANGING=no
WAIT=20                                      # seconds for an answer

if [ "$(id -u)" = 0 ]; then S=(); else S=(sudo); fi
if docker info >/dev/null 2>&1; then D=(docker); else D=(sudo docker); fi

say()     { printf '\n%s\n' "$*"; }
give_up() { printf '\nSTOPPED: %s\nNothing was changed.\n' "$*"; exit 1; }
port_of() { "${D[@]}" inspect -f '{{range $p, $b := .HostConfig.PortBindings}}{{range $b}}{{.HostPort}}{{end}}{{end}}' "$1" 2>/dev/null; }

# Asks this machine, whatever the address leads to outside. Prints the status and where it leads.
ask()    { local at="$1" path="$2"; shift 2; curl -s -m $WAIT --path-as-is --noproxy "$at" --resolve "$at:443:127.0.0.1" "$@" "https://$at$path"; }
answer() { ask "$1" "$2" -o /dev/null -w '%{http_code} %{redirect_url}'; }
page()   { ask "$1" "$2"; }

# Goes through the server blocks of a file. Prints the names of every block on port 443, with `has`
# only of those where that stands. Or with `line` puts that line in front of "location / {" of the
# one that has the name `name` or leads to the port `port`.
read -r -d '' BLOCKS <<'AWK'
{ text[NR] = $0; bare = $0; sub(/#.*/, "", bare)
  if (depth == 0 && bare ~ /^[ \t]*server[ \t]*\{/) { first = NR; secure = 0; ours = 0; names = ""; root = 0; held = 0 }
  if (bare ~ /listen[ \t][^;]*443/) secure = 1
  if (match(bare, /server_name[ \t][^;]*;/)) names = " " substr(bare, RSTART + 12, RLENGTH - 13) " "
  if (port != "" && bare ~ ("proxy_pass[ \t]+http://(127\\.0\\.0\\.1|localhost):" port "[;/ \t]")) ours = 1
  if (!root && bare ~ /^[ \t]*location[ \t]+\/[ \t]*\{/) root = NR
  if (index(bare, line) && line != "") there = 1
  if (has == "" || index(bare, has)) held = 1
  depth += gsub(/\{/, "{", bare) - gsub(/\}/, "}", bare)
  if (first && depth == 0) {
    if (secure && line == "" && held) print names
    if (secure && root && ((name != "" && index(names, " " name " ")) || ours)) { put[root] = 1; found++ }
    first = 0 } }
END { if (line == "") exit
  if (there || found != 1) exit 3
  for (n = 1; n <= NR; n++) { if (n in put) { match(text[n], /^[ \t]*/); print substr(text[n], 1, RLENGTH) line } print text[n] } }
AWK
names() { local file; for file in "$NGINX"/conf.d/*.conf; do "${S[@]}" cat "$file" | awk "$@" "$BLOCKS"; done | tr -s ' ' '\n' | grep .; }

put_back() {
  CHANGING=no
  say "Something is not as it should be, so I am putting the settings back..."
  "${S[@]}" cp -a "$KEPT/." "$NGINX/"   # first this: no line may ever name a file that is gone
  "${S[@]}" test -e "$KEPT/website" || "${S[@]}" rm -rf "$OWN" "$LIMITS"
  if "${S[@]}" nginx -t >/dev/null 2>&1 && "${S[@]}" nginx -s reload 2>/dev/null; then say "Everything is as it was before."; else say "PROBLEM: run  sudo nginx -t  and look at $KEPT"; fi
}
trap '[ "$CHANGING" = yes ] && put_back' EXIT
trap 'exit 130' INT TERM
wrong() { printf '\nWRONG: %s\n' "$*"; exit 1; }   # while changing: puts everything back

[[ "${1:-}" =~ ^(open|close|check)$ ]] || { echo "Say open, close or check."; exit 1; }
[ "$1" = close ] && WAIT=3   # there may be trouble, and then every second counts
[ -d "$NGINX/conf.d" ] || give_up "I could not find the settings of the web server."
OPEN="$("${S[@]}" grep -lE "include $OWN/" "$NGINX"/conf.d/*.conf 2>/dev/null)"
[ -n "$OPEN" ] && NOW=open || NOW=closed
[ "$1" = check ] && echo "The web address is $NOW for the website."
[ "$1 $NOW" = "close closed" ] && { echo "The web address is closed for the website already."; exit 0; }

if [ "$1" = open ] || [ $NOW = closed ]; then
  PORT="$(port_of "$NAME")"
  [ -n "$PORT" ] || give_up "the website does not run here yet. First: bash $(dirname "$0")/deploy.sh"
  FACTS="$(curl -s -m 20 "http://127.0.0.1:$PORT/api/site/start")"
  DOMAIN="$(sed -n 's/.*"website":"https:\/\/\([^"\/]*\)".*/\1/p' <<< "$FACTS")"
  [ -n "$DOMAIN" ] || give_up "the website doesn't answer, or doesn't say its address."
else
  DOMAIN="$(names -v has="include $OWN/address.conf" | grep -v '^www\.' | head -1)"   # the website may be gone
fi

if [ "$1" = check ]; then
  echo "https://$DOMAIN/             $(answer "$DOMAIN" /)"
  echo "https://$DOMAIN/admin/login  $(answer "$DOMAIN" /admin/login)"
  exit 0
fi
[ "$1" = close ] || "${S[@]}" nginx -t >/dev/null 2>&1 || give_up "the web server's settings have a mistake already. Run: sudo nginx -t"

# ---- What has to stay as it is ------------------------------------------------
OTHERS="$(names | grep -vxE "(www\.)?${DOMAIN//./\\.}" | sort -u)"
as_before() {
  local name
  for name in $OTHERS; do echo "$name/ $(answer "$name" /)"; done
  for path in /admin /admin/login /admin/search-guests /_next/nothing; do echo "$DOMAIN$path $(answer "$DOMAIN" "$path")"; done
  echo "www.$DOMAIN/admin/login $(answer "www.$DOMAIN" /admin/login)"
}
BEFORE="$(as_before)"
echo "Has to stay as it is:"; sed 's/^/        /' <<< "$BEFORE"
[ "$1" = close ] || grep -q "^$DOMAIN/admin/login 200" <<< "$BEFORE" || give_up "the login page of the staff app doesn't open."

"${S[@]}" mkdir -p "$KEPT" && "${S[@]}" cp -a "$NGINX/." "$KEPT/" || give_up "I could not copy the settings."
CHANGING=yes

# ---- Without the website ------------------------------------------------------
for file in $OPEN; do "${S[@]}" sed -i "\#include $OWN/#d" "$file" || exit 1; done
"${S[@]}" rm -rf "$OWN" "$LIMITS"

# ---- With the website ---------------------------------------------------------
if [ "$1" = open ]; then
  SERVER_PORT="$(port_of "$SERVER")"
  [ -n "$SERVER_PORT" ] || wrong "I could not find the server with the bookings ($SERVER)."
  "${S[@]}" mkdir -p "$OWN"
  "${S[@]}" tee "$LIMITS" >/dev/null <<CONF
# How many pages and questions one visitor may ask the website for: 20 a second, 80 at once.
# Photos and files don't count. Written by the website's scripts/front-door.sh.
map \$uri \$website_visitor { default \$binary_remote_addr; ~^/(_site|photos)/ ""; }
limit_req_zone \$website_visitor zone=website:10m rate=20r/s;
CONF
  "${S[@]}" tee "$OWN/address.conf" >/dev/null <<CONF
# The website has every page of this address, except those of the staff app.
location ~ ^/(?!(admin|_next)(/|$)) {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    client_max_body_size 50k;
    limit_req zone=website burst=80 nodelay;
    limit_req_status 429;
    error_page 429 502 504 /website-away.html;
}
location = /website-away.html {
    internal;
    root $OWN;
    add_header Cache-Control no-store always;
}
CONF
  "${S[@]}" tee "$OWN/server.conf" >/dev/null <<CONF
# Only the website asks these questions, from inside this machine. It says who the visitor is,
# so nobody else may.
location ~* ^/+api/+site(/|$) { return 404; }
CONF
  curl -fs -m 20 "http://127.0.0.1:$PORT/_site/away" | "${S[@]}" tee "$OWN/website-away.html" >/dev/null || wrong "I could not get the page for when the website is away."

  put_line() {   # file for this line, then how awk finds the address it belongs to
    local line="include $OWN/$1;" file text done=0; shift
    for file in "$NGINX"/conf.d/*.conf; do
      text="$("${S[@]}" cat "$file" | awk "$@" -v line="$line" "$BLOCKS")" || continue
      printf '%s\n' "$text" | "${S[@]}" tee "$file" >/dev/null; done=$((done + 1))
    done
    [ "$done" = 1 ] || wrong "I found $done places for the line $line instead of one."
  }
  put_line address.conf -v name="$DOMAIN"
  put_line server.conf -v port="$SERVER_PORT"
fi

say "What changes:"
diff -r "$KEPT/conf.d" "$NGINX/conf.d" | sed 's/^/        /'

"${S[@]}" nginx -t 2>&1 | tail -3 | sed 's/^/        /'
"${S[@]}" nginx -t >/dev/null 2>&1 || wrong "the web server doesn't accept the new settings."
"${S[@]}" nginx -s reload 2>/dev/null || wrong "the web server could not read the new settings."
sleep 2

# ---- Is everything right? -----------------------------------------------------
# Closed means: the settings from before the website. Nothing that goes wrong now may open it again.
[ "$1" = open ] || { CHANGING=no; wrong() { printf 'LOOK  %s\n' "$*"; }; }
AFTER="$(as_before)"
if [ "$AFTER" = "$BEFORE" ]; then echo "PASS  the staff app and every other address answer as before"
else diff <(echo "$BEFORE") <(echo "$AFTER"); wrong "another address answers differently now."; fi
script="$(page "$DOMAIN" /admin/login | grep -oE '/_next/static/[^"]+\.js' | head -1)"
if [ -n "$script" ] && [ "$(answer "$DOMAIN" "$script")" = "200 " ]; then echo "PASS  the files of the staff app open"; else wrong "the files of the staff app don't open."; fi

if [ "$1" = open ]; then
  check() { [ "$2" = "$3" ] && echo "PASS  $1" || wrong "$1: $2 instead of $3"; }
  grep -q 'id="given"' <<< "$(page "$DOMAIN" /)" || wrong "the first page is not the website."
  [[ "$FACTS" == *'"software":true'* ]] && SOFTWARE=/software || SOFTWARE=""   # only its maker has a page about it
  for path in / /rooms /booking /contact $SOFTWARE /robots.txt /icon.svg /api/site/start; do check "$path opens" "$(answer "$DOMAIN" "$path")" "200 "; done
  check "www. leads to the address without it" "$(answer "www.$DOMAIN" /rooms)" "301 https://$DOMAIN/rooms"
  API="$(names -v has="include $OWN/server.conf" | head -1)"
  for path in /api/site/start /API/site/start //api//site/start /api/%73ite/start; do check "the server's own address doesn't answer $path" "$(answer "$API" "$path")" "404 "; done
  CHANGING=no
  say "DONE. https://$DOMAIN/ shows the website. The settings from before are in $KEPT"
  echo "If anything looks wrong:  bash $0 close"
else
  say "DONE. The website is off the web address: https://$DOMAIN/ answers $(answer "$DOMAIN" /)"
fi
