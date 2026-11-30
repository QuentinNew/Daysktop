#!/usr/bin/env bash
# Point this worktree at its own Postgres database.
#
# One shared Postgres container (localhost:5432, started from the main
# worktree's docker-compose.yml), one database per worktree:
#   - the main worktree keeps the original "daysktop" database
#   - every other worktree gets "daysktop_<worktree-dir-name>"
# Override with DB_NAME=<name> ./scripts/db-worktree.sh
#
# Safe to re-run: creates the database if missing, rewrites only the
# DATABASE_URL line in apps/backend/.env, then applies migrations + seed.
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

normalize() { printf '%s' "$1" | tr '\\' '/' | tr '[:upper:]' '[:lower:]'; }

# First entry of `git worktree list` is the main worktree. All docker compose
# commands target its project directory so every worktree shares the same
# container and volume instead of starting its own on port 5432.
MAIN_WT="$(git worktree list --porcelain | awk '/^worktree /{print $2; exit}')"
THIS_WT="$(git rev-parse --show-toplevel)"
compose() { docker compose --project-directory "$MAIN_WT" "$@"; }

if [ -n "${DB_NAME:-}" ]; then
  DB="$DB_NAME"
elif [ "$(normalize "$THIS_WT")" = "$(normalize "$MAIN_WT")" ]; then
  DB="daysktop"
else
  slug="$(basename "$THIS_WT" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]\{1,\}/_/g; s/^_*//; s/_*$//; s/_\{2,\}/_/g' | cut -c1-40)"
  [ -n "$slug" ] || slug="wt"
  DB="daysktop_${slug}"
fi

echo "Worktree : $THIS_WT"
echo "Database : $DB"

compose up -d postgres >/dev/null

exists="$(compose exec -T postgres psql -U daysktop -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB'")"
if [ "$exists" != "1" ]; then
  compose exec -T postgres createdb -U daysktop "$DB"
  echo "Created database \"$DB\""
fi

ENV_FILE="apps/backend/.env"
touch "$ENV_FILE"
tmp="$ENV_FILE.tmp.$$"
grep -v '^DATABASE_URL=' "$ENV_FILE" > "$tmp" || true
printf 'DATABASE_URL="postgresql://daysktop:daysktop@localhost:5432/%s?schema=public"\n' "$DB" >> "$tmp"
mv "$tmp" "$ENV_FILE"
echo "Updated $ENV_FILE"

if [ ! -d apps/backend/node_modules ]; then
  echo "apps/backend/node_modules is missing: run npm install there, then re-run this script." >&2
  exit 1
fi

cd apps/backend
npx prisma migrate deploy
npx prisma db seed
echo "Done. This worktree's backend now uses database \"$DB\"."
