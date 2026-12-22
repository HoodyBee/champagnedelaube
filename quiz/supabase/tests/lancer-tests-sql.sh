#!/usr/bin/env bash
# Teste le schéma multijoueur sur une base PostgreSQL 16 de TEST (jamais sur votre projet de production).
# Usage, depuis le dossier quiz/ :
#   PGHOST=localhost PGPORT=5432 PGUSER=postgres ./supabase/tests/lancer-tests-sql.sh qztest
# La base doit exister et être en UTF-8 (CREATE DATABASE qztest ENCODING 'UTF8').
set -euo pipefail
BASE="${1:?Indiquez le nom de la base de test, par exemple qztest}"
LOG="$(mktemp)"
psql -v ON_ERROR_STOP=1 -q -d "$BASE" -f supabase/tests/roles-test.sql
psql -v ON_ERROR_STOP=1 -q -d "$BASE" -f supabase/schema.sql
psql -v ON_ERROR_STOP=1 -d "$BASE" -f supabase/tests/scenario-multijoueur.sql > "$LOG" 2>&1 || { cat "$LOG"; exit 1; }
if grep -q "FAIL" "$LOG"; then
  cat "$LOG"
  echo "ÉCHEC"
  exit 1
fi
CONTROLES=$(grep -c " OK" "$LOG" || true)
echo "Scénario multijoueur : aucun échec. Contrôles de refus comme prévu : ${CONTROLES}."
