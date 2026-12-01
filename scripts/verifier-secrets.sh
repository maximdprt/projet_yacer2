#!/usr/bin/env bash
# =============================================================================
# Vérifie qu'aucune clé ou mot de passe n'apparaît dans les fichiers.
# Usage :
#   bash scripts/verifier-secrets.sh              # fichiers suivis par git
#   bash scripts/verifier-secrets.sh --indexes    # fichiers ajoutés à l'index (avant commit)
#   bash scripts/verifier-secrets.sh f1 f2 ...    # fichiers donnés
# Code de sortie : 0 si rien trouvé, 1 si une clé probable est trouvée.
# Les valeurs trouvées ne sont JAMAIS affichées : seulement le fichier, la ligne et le type.
# =============================================================================
set -uo pipefail

# Motifs de secrets (expressions régulières étendues).
declare -A MOTIFS=(
  ["JWT (clé Supabase)"]='eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}'
  ["Clé de type sk-"]='sk-[A-Za-z0-9_-]{20,}'
  ["Jeton GitHub"]='(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}'
  ["Webhook Discord"]='discord(app)?\.com/api/webhooks/[0-9]{10,}/[A-Za-z0-9_-]{20,}'
  ["Clé privée"]='-----BEGIN [A-Z ]*PRIVATE KEY-----'
  ["Variable secrète remplie"]='^[[:space:]]*(export[[:space:]]+)?(SUPABASE_SERVICE_ROLE_KEY|SUPABASE_DB_PASSWORD|SMTP_PASSWORD|MISTRAL_API_KEY|GITHUB_TOKEN|WORKER_SECRET|OPS_SECRET|BACKUP_ENCRYPTION_KEY|DISCORD_WEBHOOK_URL|SUPABASE_ACCESS_TOKEN)[[:space:]]*=[[:space:]]*["'"'"']?[^[:space:]"'"'"'$<]{8,}'
  ["Mot de passe d'application Gmail"]='(SMTP_PASS(WORD)?|smtp_pass(word)?)[^=:]*[=:][[:space:]]*["'"'"']?[a-z]{4}[[:space:]]?[a-z]{4}[[:space:]]?[a-z]{4}[[:space:]]?[a-z]{4}'
)

# Fichiers ignorés : modèles sans valeurs, ce script lui-même, dépendances, binaires.
ignorer() {
  case "$1" in
    .env.example|*/.env.example|scripts/verifier-secrets.sh|package-lock.json|*.png|*.jpg|*.jpeg|*.gif|*.ico|*.pdf|*.woff|*.woff2) return 0 ;;
    node_modules/*|.next/*) return 0 ;;
  esac
  return 1
}

# Liste des fichiers à analyser.
fichiers=()
if [ "${1:-}" = "--indexes" ]; then
  while IFS= read -r f; do fichiers+=("$f"); done < <(git diff --cached --name-only --diff-filter=ACMR)
elif [ "$#" -gt 0 ]; then
  fichiers=("$@")
else
  while IFS= read -r f; do fichiers+=("$f"); done < <(git ls-files)
fi

trouve=0
for f in "${fichiers[@]}"; do
  [ -f "$f" ] || continue
  ignorer "$f" && continue
  # Un fichier .env (hors .env.example) ne doit jamais être suivi par git.
  case "$(basename "$f")" in
    .env|.env.local|.env.*.local|.env.production|.env.development)
      echo "SECRET POSSIBLE : $f est un fichier d'environnement (ne jamais le committer)."
      trouve=1
      continue ;;
  esac
  for type in "${!MOTIFS[@]}"; do
    # -n : numéros de ligne ; on n'affiche que le numéro, jamais le contenu.
    lignes=$(grep -nEI -- "${MOTIFS[$type]}" "$f" 2>/dev/null | cut -d: -f1 | tr '\n' ' ')
    if [ -n "$lignes" ]; then
      echo "SECRET POSSIBLE : $f (lignes $lignes) — $type"
      trouve=1
    fi
  done
done

if [ "$trouve" -ne 0 ]; then
  echo ""
  echo "Des clés semblent présentes. Retire-les (elles vont dans .env.local, Vercel, GitHub Actions ou Supabase Vault)."
  exit 1
fi
echo "Aucun secret détecté (${#fichiers[@]} fichiers analysés)."
exit 0
