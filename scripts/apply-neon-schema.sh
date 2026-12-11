#!/usr/bin/env bash
# Reconstruit le schéma complet sur une base Neon vide (ex. nouvelle branche).
#   1. couche de compatibilité (rôles, app_auth.users, storage)
#   2. migrations historiques, en remplaçant auth.users -> app_auth.users
#   3. pont Neon Auth / Data API / Storage + correctif auth.uid()
# Usage : DATABASE_URL_UNPOOLED=... scripts/apply-neon-schema.sh
# Prérequis : Data API activée (neonctl data-api create ... --auth-provider neon_auth)
set -euo pipefail
: "${DATABASE_URL_UNPOOLED:?DATABASE_URL_UNPOOLED requis}"
cd "$(dirname "$0")/.."
run() { psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -q "$@"; }
run -f neon/00_compat_supabase.sql
for f in neon/migrations/*.sql; do
  echo "→ $f"
  sed 's/auth\.users/app_auth.users/g' "$f" | run
done
run -f neon/01_neon_bridge.sql
run -f neon/02_auth_uid_fix.sql
echo "Schéma appliqué."
