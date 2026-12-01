#!/usr/bin/env bash
# =============================================================================
# Sauvegarde manuelle locale, au même format que .github/workflows/sauvegarde.yml :
# dump (rôles, schéma, données) → tar.gz → chiffrement AES-256-CBC (PBKDF2).
# Prérequis : CLI Supabase (npx supabase ; `db dump` utilise Docker : à lancer en CI de préférence), openssl.
# Variables lues dans .env.local ou l'environnement :
#   SUPABASE_DB_URL_POOLER   chaîne du pooler de session (IPv4), mot de passe inclus
#   BACKUP_ENCRYPTION_KEY    clé de chiffrement (openssl rand -hex 32)
# =============================================================================
set -euo pipefail

if [ -f .env.local ]; then
  # Charge uniquement les deux variables utiles, sans les afficher.
  SUPABASE_DB_URL_POOLER="${SUPABASE_DB_URL_POOLER:-$(grep -E '^SUPABASE_DB_URL_POOLER=' .env.local | cut -d= -f2- || true)}"
  BACKUP_ENCRYPTION_KEY="${BACKUP_ENCRYPTION_KEY:-$(grep -E '^BACKUP_ENCRYPTION_KEY=' .env.local | cut -d= -f2- || true)}"
fi
: "${SUPABASE_DB_URL_POOLER:?SUPABASE_DB_URL_POOLER manquante}"
: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY manquante}"
export BACKUP_ENCRYPTION_KEY

dossier=$(mktemp -d)
trap 'rm -rf "$dossier"' EXIT

echo "Dump en cours…"
npx supabase db dump --db-url "$SUPABASE_DB_URL_POOLER" -f "$dossier/roles.sql" --role-only
npx supabase db dump --db-url "$SUPABASE_DB_URL_POOLER" -f "$dossier/schema.sql"
npx supabase db dump --db-url "$SUPABASE_DB_URL_POOLER" -f "$dossier/data.sql" --use-copy --data-only

mkdir -p sauvegardes
nom="sauvegardes/sauvegarde-$(date -u +%Y%m%d-%H%M).tar.gz.enc"
tar -czf - -C "$dossier" . | openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_ENCRYPTION_KEY -out "$nom"
echo "Sauvegarde chiffrée : $nom (dossier sauvegardes/ ignoré par git ; à supprimer après 8 semaines)."
