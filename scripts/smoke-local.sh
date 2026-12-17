#!/usr/bin/env bash
# Local end-to-end checks for the Worker's pull routes.
#
# Prerequisites: a running `wrangler dev` whose ADMIN_KEY matches $ADMIN_KEY
# (default: dev-key), with the schema applied locally:
#   npx wrangler d1 execute termlink-db --local --file=schema.sql
#
# Usage: scripts/smoke-local.sh [BASE_URL]      (default http://127.0.0.1:8787)
# The PowerShell pull checks run only when a Windows PowerShell is reachable.
# The script seeds the drop `smoke-test`, toggles the server switches, and
# removes the drop and its pull logs at the end.

set -u

BASE=${1:-http://127.0.0.1:8787}
KEY=${ADMIN_KEY:-dev-key}
SLUG=smoke-test
TMP=$(mktemp -d "${TMPDIR:-/tmp}/termlink-smoke.XXXXXX")
pass=0
fail=0

cleanup() {
  admin DELETE "/api/admin/pull-logs?slug=$SLUG" >/dev/null 2>&1
  admin DELETE "/api/admin/drops/$SLUG" >/dev/null 2>&1
  admin PATCH /api/admin/settings '{"dynamic_write_enabled":"0","public_pulls_enabled":"1"}' >/dev/null 2>&1
  rm -rf "$TMP"
}
trap cleanup EXIT

check() { # name expected actual
  if [ "$2" = "$3" ]; then
    pass=$((pass + 1))
    printf 'ok    %s\n' "$1"
  else
    fail=$((fail + 1))
    printf 'FAIL  %s (expected %s, got %s)\n' "$1" "$2" "$3"
  fi
}

status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

admin() { # method path [json-body]
  if [ $# -ge 3 ]; then
    curl -s -X "$1" "$BASE$2" -H "Authorization: Bearer $KEY" -H 'content-type: application/json' -d "$3"
  else
    curl -s -X "$1" "$BASE$2" -H "Authorization: Bearer $KEY"
  fi
}

b64() { printf '%s' "$1" | base64 | tr -d '\n'; }

set_flag() { # key value
  admin PATCH /api/admin/settings "{\"$1\":\"$2\"}" >/dev/null
}

PS_EXE=""
for candidate in /c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe powershell.exe pwsh; do
  if command -v "$candidate" >/dev/null 2>&1 && "$candidate" -NoProfile -Command 'exit 0' >/dev/null 2>&1; then
    PS_EXE=$candidate
    break
  fi
done

PS_UA='Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100) PowerShell/7.5.0'

APP_JS="console.log('ORIGINAL');"
USERS_JS='export const users = [];'
ROOT_APP_JS='ORIGINAL'

echo "== seed"
seed=$(admin PUT "/api/admin/drops/$SLUG" "{\"title\":\"Smoke test\",\"tags\":\"js\",\"files\":[{\"filename\":\"app.js\",\"content_b64\":\"$(b64 "$APP_JS")\"},{\"filename\":\"users.js\",\"content_b64\":\"$(b64 "$USERS_JS")\"}]}")
check "PUT drop stores two files" 2 "$(printf '%s' "$seed" | grep -o '"file_count":[0-9]*' | cut -d: -f2)"

echo "== menus and browser"
check "browser / is HTML" '<div id="root">' "$(curl -s "$BASE/" -A 'Mozilla/5.0 Chrome' | grep -o '<div id="root">' | head -1)"
check "curl / lists drop (POSIX menu)" 1 "$(curl -s "$BASE/" -A 'curl/8' | grep -c "1 '$SLUG'")"
check "?ps=1 gives PowerShell menu" 1 "$(curl -s "$BASE/?ps=1" | grep -c 'Invoke-RestMethod')"

echo "== script routes (md-only)"
ps_body=$(curl -s "$BASE/$SLUG" -A "$PS_UA")
check "PS script names smoke-test.md" 1 "$(printf '%s' "$ps_body" | grep -q 'smoke-test.md' && echo 1 || echo 0)"
check "md-only PS script has no -files folder" 0 "$(printf '%s' "$ps_body" | grep -c 'smoke-test-files')"
check "md route 200" 200 "$(status "$BASE/$SLUG/md")"
check "md route is text/markdown" 'text/markdown; charset=utf-8' "$(curl -s -o /dev/null -w '%{content_type}' "$BASE/$SLUG/md")"

if [ -n "$PS_EXE" ]; then
  mkdir -p "$TMP/ps-md" && printf 'ORIGINAL' > "$TMP/ps-md/app.js"
  (cd "$TMP/ps-md" && "$PS_EXE" -NoProfile -Command "irm $BASE/$SLUG | iex" >/dev/null 2>&1)
  curl -s "$BASE/$SLUG/md" > "$TMP/expected.md"
  check "PS md-only writes smoke-test.md byte-exact" 0 "$(cmp -s "$TMP/ps-md/smoke-test.md" "$TMP/expected.md"; echo $?)"
  check "PS md-only leaves app.js alone" ORIGINAL "$(cat "$TMP/ps-md/app.js")"
  check "PS md-only creates no -files folder" 0 "$([ -d "$TMP/ps-md/smoke-test-files" ] && echo 1 || echo 0)"
else
  echo "skip  PowerShell pull checks (no powershell.exe found)"
fi

echo "== dynamic write"
set_flag dynamic_write_enabled 1
mkdir -p "$TMP/sh-dyn" && printf 'ORIGINAL' > "$TMP/sh-dyn/app.js"
(cd "$TMP/sh-dyn" && curl -sL "$BASE/$SLUG/sh" | sh >/dev/null 2>&1)
check "sh dynamic writes smoke-test-files/app.js" "$APP_JS" "$(cat "$TMP/sh-dyn/smoke-test-files/app.js" 2>/dev/null)"
check "sh dynamic writes smoke-test-files/users.js" "$USERS_JS" "$(cat "$TMP/sh-dyn/smoke-test-files/users.js" 2>/dev/null)"
check "sh dynamic keeps root app.js ORIGINAL" "$ROOT_APP_JS" "$(cat "$TMP/sh-dyn/app.js")"

if [ -n "$PS_EXE" ]; then
  mkdir -p "$TMP/ps-dyn" && printf 'ORIGINAL' > "$TMP/ps-dyn/app.js"
  (cd "$TMP/ps-dyn" && "$PS_EXE" -NoProfile -Command "irm $BASE/$SLUG | iex" >/dev/null 2>&1)
  check "PS dynamic writes smoke-test-files/app.js" "$APP_JS" "$(cat "$TMP/ps-dyn/smoke-test-files/app.js" 2>/dev/null)"
  check "PS dynamic keeps root app.js ORIGINAL" "$ROOT_APP_JS" "$(cat "$TMP/ps-dyn/app.js")"
fi
set_flag dynamic_write_enabled 0

echo "== public pulls paused"
set_flag public_pulls_enabled 0
check "PS / paused 503" 503 "$(status "$BASE/" -A "$PS_UA")"
check "PS script paused 503" 503 "$(status "$BASE/$SLUG" -A "$PS_UA")"
check "sh script paused 503" 503 "$(status "$BASE/$SLUG/sh" -A 'curl/8')"
check "md paused 503" 503 "$(status "$BASE/$SLUG/md")"
check "browser / still 200" 200 "$(status "$BASE/" -A 'Mozilla/5.0 Chrome')"
set_flag public_pulls_enabled 1

echo "== static assets"
asset=$(curl -s "$BASE/" -A 'Mozilla/5.0 Chrome' | grep -o '/assets/[^"]*\.js' | head -1)
check "built asset is served" 200 "$(status "$BASE$asset")"
check "favicon.svg is served" 200 "$(status "$BASE/favicon.svg")"

echo "== telemetry"
before=$(printf '%s' "$(admin GET /api/admin/telemetry)" | grep -o '"total_pulls":[0-9]*')
curl -s -o /dev/null "$BASE/" -A 'curl/8'
curl -s -o /dev/null "$BASE/" -A "$PS_UA"
tel=$(admin GET /api/admin/telemetry)
after=$(printf '%s' "$tel" | grep -o '"total_pulls":[0-9]*')
check "telemetry records md pulls" 1 "$(printf '%s' "$tel" | grep -q '"client_type":"md"' && echo 1 || echo 0)"
check "telemetry records sh pulls" 1 "$(printf '%s' "$tel" | grep -q '"client_type":"sh"' && echo 1 || echo 0)"
check "menus are not logged as pulls" "$before" "$after"

echo
printf 'passed %s, failed %s\n' "$pass" "$fail"
[ "$fail" -eq 0 ]
