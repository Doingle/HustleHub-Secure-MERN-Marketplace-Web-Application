#!/usr/bin/env bash
# Smoke test for the running docker compose stack. Exits non-zero on the first check that fails.
#
#   docker compose up --build -d --wait
#   bash scripts/docker-smoke.sh                 (defaults: https://localhost:8443 and http://localhost:8080)
#   bash scripts/docker-smoke.sh https://localhost:9443 http://localhost:9080
set -euo pipefail

HTTPS_BASE="${1:-https://localhost:8443}"
HTTP_BASE="${2:-http://localhost:8080}"

pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1"; exit 1; }
# -k because the local certificate is self-signed
get()  { curl -sk --max-time 20 "$@"; }

# 1. the API answers through nginx, over HTTPS
get "$HTTPS_BASE/api/health" | grep -q '"status":"ok"' && pass "API answers through nginx over HTTPS" || fail "API health check"

# 2. plain HTTP only redirects to HTTPS
code=$(curl -s --max-time 20 -o /dev/null -w '%{http_code}' "$HTTP_BASE/")
[ "$code" = "301" ] && pass "HTTP redirects to HTTPS (301)" || fail "HTTP redirect (got $code)"

# 3. the app shell carries the security headers
headers=$(get -I "$HTTPS_BASE/")
for header in content-security-policy strict-transport-security x-content-type-options x-frame-options; do
  echo "$headers" | grep -qi "^$header:" && pass "app sends $header" || fail "app is missing $header"
done

# 4. the API sends its CSP exactly once (nginx must not duplicate it)
count=$(get -I "$HTTPS_BASE/api/health" | grep -ci '^content-security-policy:' || true)
[ "$count" = "1" ] && pass "API sends one Content-Security-Policy header" || fail "API sends $count CSP headers"

# 5. register and log in through the whole stack: nginx -> API -> MongoDB
email="smoke_$(date +%s)_$RANDOM@example.com"
password="Cobalt-$RANDOM-Harbour-9x!"
code=$(get -o /dev/null -w '%{http_code}' -X POST "$HTTPS_BASE/api/auth/register" -H 'Content-Type: application/json' \
  -d "{\"fullName\":\"Smoke Test\",\"email\":\"$email\",\"password\":\"$password\",\"accountType\":\"client\"}")
[ "$code" = "201" ] && pass "registration works (201)" || fail "registration (got $code)"

login=$(get -X POST "$HTTPS_BASE/api/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$email\",\"password\":\"$password\"}")
echo "$login" | grep -q '"token"' && pass "login returns a token (data is stored in MongoDB)" || fail "login"

# 6. a protected route refuses a request without a token
code=$(get -o /dev/null -w '%{http_code}' "$HTTPS_BASE/api/auth/me")
[ "$code" = "401" ] && pass "protected route refuses a request without a token (401)" || fail "protected route (got $code)"

# 7. the admin account is created and never gets a session from the password alone:
#    before enrolling it must set up 2FA, afterwards it must send a code
docker compose exec -T api npm run seed:admin >/dev/null 2>&1 && pass "admin account seeded"
admin=$(get -X POST "$HTTPS_BASE/api/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"${ADMIN_EMAIL:-admin@example.com}\",\"password\":\"$(grep '^ADMIN_PASSWORD=' .env | cut -d= -f2-)\"}")
echo "$admin" | grep -qE '"twoFactor(Setup)?Required":true' && ! echo "$admin" | grep -q '"token"' \
  && pass "admin login needs 2FA and issues no session from the password alone" || fail "admin 2FA requirement"

# 8. the API logs structured events, and the password and the full email address are in none of them
logs=$(docker compose logs --no-color api 2>/dev/null)
echo "$logs" | grep -q '"event":"http.request"' && pass "every request is logged" || fail "no request log lines"
echo "$logs" | grep -q '"event":"auth.register"' && pass "registration is logged" || fail "no registration event in the logs"
echo "$logs" | grep -q '"event":"auth.login.success"' && pass "successful login is logged" || fail "no login event in the logs"
if echo "$logs" | grep -qF "$password"; then fail "the password appears in the logs"; else pass "the password is not in the logs"; fi
if echo "$logs" | grep -qF "$email"; then fail "the full email address appears in the logs"; else pass "the full email address is not in the logs"; fi

echo "All smoke checks passed"
