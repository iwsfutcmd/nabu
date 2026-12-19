#!/usr/bin/env bash
# A running instance, end to end through Caddy (deploy/compose.yaml): the app is served over
# HTTPS under its Content-Security-Policy, the API gets the settings compose passes it, and a learner
# signs up, uploads events (a 10 MB one is refused), syncs them back, exports the account and deletes
# it (gameplan §14.4–14.5).
#
#   deploy/smoke.sh [https://localhost[:port]]   (CI: Caddy on a free port, deploy/compose.ci.yaml)
#
# For "localhost", Caddy's certificate comes from its own CA: curl skips verification then.
set -euo pipefail
BASE="${1:-https://localhost}"
CURL=(curl --silent --show-error --fail-with-body)
# For answers that are meant to be errors.
ANY=(curl --silent --show-error)
[[ "$BASE" == https://localhost* ]] && CURL+=(--insecure) && ANY+=(--insecure)
json() { python3 -c "import json,sys; print(json.load(sys.stdin)$1)"; }
step() { echo "== $*"; }

step "the app and the API answer on one origin"
for _ in $(seq 1 60); do "${CURL[@]}" "$BASE/healthz" >/dev/null 2>&1 && break; sleep 2; done
"${CURL[@]}" "$BASE/healthz" | grep -q '"ok":true'
"${CURL[@]}" "$BASE/" | grep -qi '<!doctype html>'
"${CURL[@]}" "$BASE/bundles/index.json" | json "['courses'][0]['id']" >/dev/null
"${CURL[@]}" -o /dev/null -w '%{http_code}\n' "$BASE/some/deep/link" | grep -q 200

step "the app is served under its Content-Security-Policy, with its theme script a file of its own"
"${CURL[@]}" -D - -o /dev/null "$BASE/" | grep -qi "^content-security-policy: default-src 'self'; script-src 'self'"
"${CURL[@]}" "$BASE/theme.js" | grep -q "nabu.theme"

step "the API gets the settings compose passes it (NABU_GAME, set or empty)"
# Only where this machine runs the instance: a remote one is checked through HTTPS alone.
COMPOSE=(docker compose -f "$(dirname "$0")/compose.yaml")
if command -v docker >/dev/null 2>&1 && "${COMPOSE[@]}" ps --status running --services 2>/dev/null | grep -qx api; then
  # Defined in the container, and the caller's value where the caller sets one.
  "${COMPOSE[@]}" exec -T api node -e 'const [set, want] = process.argv.slice(1); process.exit("NABU_GAME" in process.env && (set !== "1" || process.env.NABU_GAME === want) ? 0 : 1)' \
    "${NABU_GAME+1}" "${NABU_GAME:-}"
else
  echo "   skipped: no running compose project here"
fi

step "a learner signs up"
EMAIL="smoke-$(date +%s)-$RANDOM@example.com"
PASSWORD="correct horse battery staple"
TOKEN=$("${CURL[@]}" -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" "$BASE/v1/auth/sign-up" | json "['token']")
AUTH=(-H "Authorization: Bearer $TOKEN")

step "uploads a session and reads it back"
SESSION=$(python3 -c "import uuid; print(uuid.uuid4())")
EVENT=$(python3 -c "import uuid; print(uuid.uuid4())")
BUNDLE=$("${CURL[@]}" "$BASE/bundles/fa/manifest.json" | json "['id']")
cat > /tmp/nabu-smoke-events.json <<EOF
{"events":[{"type":"session_started","id":"$EVENT","schema":2,"device":"smoke","course":"fa","orthography":"fa-Arab/standard","support":"en","bundle":"$BUNDLE","session":"$SESSION","clientTime":"2026-03-01T09:00:00.000Z","localDate":"2026-03-01","tz":"UTC","mode":"lesson","node":"fa.greetings","seed":1,"exercises":1,"planner":"smoke"}]}
EOF
UPLOAD=$("${CURL[@]}" "${AUTH[@]}" -H 'Content-Type: application/json' --data @/tmp/nabu-smoke-events.json "$BASE/v1/events")
echo "$UPLOAD" | json "['accepted']" | grep -qx 1
"${CURL[@]}" "${AUTH[@]}" "$BASE/v1/events?since=0" | json "['events'][0]['id']" | grep -qx "$EVENT"

step "refuses a 10 MB upload with 413, before reading it"
python3 -c "import sys; sys.stdout.write('{\"events\":[{\"pad\":\"' + 'x' * 10_000_000 + '\"}]}')" > /tmp/nabu-smoke-large.json
STATUS=$("${ANY[@]}" "${AUTH[@]}" -H 'Content-Type: application/json' --data-binary @/tmp/nabu-smoke-large.json -o /dev/null -w '%{http_code}' "$BASE/v1/events" || true)
rm -f /tmp/nabu-smoke-large.json
[[ "$STATUS" == 413 ]]

step "exports the account"
"${CURL[@]}" "${AUTH[@]}" "$BASE/v1/export" | json "['user']['email']" | grep -qx "$EMAIL"

step "deletes it"
"${CURL[@]}" "${AUTH[@]}" -X DELETE -H 'Content-Type: application/json' -d "{\"password\":\"$PASSWORD\"}" -o /dev/null -w '%{http_code}\n' "$BASE/v1/account" | grep -qx 204
STATUS=$(curl --silent --insecure -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" "$BASE/v1/auth/sign-in")
[[ "$STATUS" == 401 ]]

echo "smoke: ok"
