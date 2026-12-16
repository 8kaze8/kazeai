#!/bin/bash
# Local admin test stack: PostgreSQL 17 (:54339) with the repo's migrations
# and seed, PostgREST (:54340) and a Supabase-like gateway (:54341).
# Needs Homebrew postgresql@17 and postgrest. State lives in $ADMIN_STACK_DIR
# (default: $TMPDIR/kazeos-admin-stack).
#
#   scripts/verify/admin/stack.sh up      init + start db, migrate, seed, rest, gateway
#   scripts/verify/admin/stack.sh reset   fresh database (migrations + seed)
#   scripts/verify/admin/stack.sh anon    print the anon key (JWT) for the app
#   scripts/verify/admin/stack.sh down    stop everything
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../.." && pwd)
STATE=${ADMIN_STACK_DIR:-${TMPDIR:-/tmp}/kazeos-admin-stack}
export ADMIN_STACK_DIR=$STATE
PG=/opt/homebrew/opt/postgresql@17/bin
PORT=54339
PSQL="$PG/psql -h 127.0.0.1 -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
mkdir -p "$STATE"

reset() {
  $PSQL -c "drop database if exists kaze with (force)" -c "create database kaze"
  $PSQL -c "alter database kaze set search_path = \"\$user\", public, extensions"
  $PSQL -d kaze -f "$HERE/stub.sql"
  for f in $(cd "$REPO/supabase/migrations" && ls *.sql | sort); do
    $PSQL -d kaze -1 -f "$REPO/supabase/migrations/$f"
  done
  (cd "$REPO" && SUPABASE_DB_URL="postgres://postgres@127.0.0.1:$PORT/kaze" \
    NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54341 \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local-key-unused-by-the-seed \
    npx tsx scripts/seed.ts)
  rm -rf "$STATE/storage"
  $PSQL -d kaze -c "notify pgrst, 'reload schema'"
}

case "${1:-}" in
  up)
    if [ ! -d "$STATE/pgdata" ]; then
      "$PG/initdb" -D "$STATE/pgdata" -U postgres --auth=trust -E UTF8 >/dev/null
    fi
    "$PG/pg_ctl" -D "$STATE/pgdata" -o "-p $PORT -k ''" -l "$STATE/pg.log" -w start >/dev/null 2>&1 </dev/null
    reset
    cat > "$STATE/postgrest.conf" <<EOF
db-uri = "postgres://authenticator:authenticator@127.0.0.1:$PORT/kaze"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "p8-local-jwt-secret-that-is-at-least-32-characters"
server-port = 54340
server-host = "127.0.0.1"
EOF
    nohup postgrest "$STATE/postgrest.conf" > "$STATE/postgrest.log" 2>&1 </dev/null &
    echo $! > "$STATE/postgrest.pid"
    (cd "$REPO" && nohup node "$HERE/gateway.mjs" > "$STATE/gateway.log" 2>&1 </dev/null & echo $! > "$STATE/gateway.pid")
    sleep 1
    echo "stack up: gateway http://127.0.0.1:54341 (state: $STATE)"
    ;;
  reset) reset ;;
  anon) (cd "$REPO" && node "$HERE/gateway.mjs" sign '{"role":"anon","iss":"local","exp":2000000000}') ;;
  down)
    for p in gateway postgrest; do
      [ -f "$STATE/$p.pid" ] && kill "$(cat "$STATE/$p.pid")" 2>/dev/null || true
      rm -f "$STATE/$p.pid"
    done
    "$PG/pg_ctl" -D "$STATE/pgdata" -m fast stop >/dev/null 2>&1 || true
    ;;
  *) echo "usage: $0 up|reset|anon|down"; exit 1 ;;
esac
