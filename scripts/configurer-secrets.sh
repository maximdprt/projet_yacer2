#!/usr/bin/env bash
# =============================================================================
# Pousse les variables de .env.local vers Vercel (production, preview, development)
# et vers les secrets GitHub Actions, SANS JAMAIS LES AFFICHER.
# Prérequis : Vercel et GitHub déjà connectés (`vercel link`, `gh`), fichier .env.local rempli.
# Le script ne fait AUCUNE commande de connexion.
# Usage : bash scripts/configurer-secrets.sh [--vercel] [--github]   (les deux par défaut)
# =============================================================================
set -euo pipefail

[ -f .env.local ] || { echo ".env.local introuvable."; exit 1; }

faire_vercel=1
faire_github=1
if [ "$#" -gt 0 ]; then
  faire_vercel=0; faire_github=0
  for a in "$@"; do
    case "$a" in --vercel) faire_vercel=1 ;; --github) faire_github=1 ;; esac
  done
fi

# Lit une variable de .env.local sans l'afficher.
valeur() { grep -E "^$1=" .env.local | head -1 | cut -d= -f2- ; }

# Variables de l'application (Vercel).
VARS_VERCEL=(
  NEXT_PUBLIC_APP_NAME NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY
  SUPABASE_SERVICE_ROLE_KEY SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASSWORD EMAIL_FROM EMAIL_DAILY_LIMIT
  CONTACT_EMAIL WORKER_SECRET OPS_SECRET
)

# Secrets des GitHub Actions (nom du secret = nom de la variable).
# SUPABASE_ACCESS_TOKEN et SUPABASE_DB_URL_POOLER ne sont pas dans .env.example :
# ajoute-les à .env.local le temps de lancer ce script (ou via `gh secret set`).
VARS_GITHUB=(
  SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD SUPABASE_PROJECT_REF SUPABASE_DB_URL_POOLER
  BACKUP_ENCRYPTION_KEY OPS_SECRET NEXT_PUBLIC_SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY
)

if [ "$faire_vercel" -eq 1 ]; then
  echo "== Vercel =="
  for nom in "${VARS_VERCEL[@]}"; do
    v="$(valeur "$nom" || true)"
    [ -n "$v" ] || { echo "  $nom : vide, ignorée"; continue; }
    for env in production preview development; do
      # On retire l'ancienne valeur si elle existe, puis on ajoute (valeur passée par stdin).
      vercel env rm "$nom" "$env" --yes >/dev/null 2>&1 || true
      printf '%s' "$v" | vercel env add "$nom" "$env" >/dev/null
    done
    echo "  $nom : envoyée"
  done
fi

if [ "$faire_github" -eq 1 ]; then
  echo "== GitHub Actions =="
  for nom in "${VARS_GITHUB[@]}"; do
    v="$(valeur "$nom" || true)"
    [ -n "$v" ] || { echo "  $nom : vide, ignorée"; continue; }
    printf '%s' "$v" | gh secret set "$nom" >/dev/null
    echo "  $nom : envoyé"
  done
  # URL de production (utilisée par surveillance.yml et smoke.yml).
  url="$(valeur NEXT_PUBLIC_SITE_URL || true)"
  if [ -n "$url" ]; then
    printf '%s' "$url" | gh secret set PRODUCTION_URL >/dev/null
    echo "  PRODUCTION_URL : envoyé"
  fi
fi

echo "Terminé. Aucune valeur n'a été affichée."

# Supabase Vault (URL du site + WORKER_SECRET, lus par pg_cron pour appeler le worker) :
# exécuter scripts/configurer-vault.sql dans l'éditeur SQL après avoir remplacé les
# deux valeurs entre chevrons (ne jamais committer le fichier rempli).
