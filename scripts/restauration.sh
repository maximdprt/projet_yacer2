#!/usr/bin/env bash
# =============================================================================
# Restauration d'une sauvegarde chiffrée vers une base cible.
# Usage :
#   BACKUP_ENCRYPTION_KEY=... bash scripts/restauration.sh <fichier.tar.gz.enc> ["<URL postgres cible>"]
# La cible peut aussi venir de la variable CIBLE. CONFIRMER=oui saute la question
# (utilisé par .github/workflows/sauvegarde.yml pour la restauration d'essai en CI).
# Exemple (base Supabase locale de la CI) :
#   bash scripts/restauration.sh sauvegarde-20261206.tar.gz.enc "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
# Prérequis : openssl, psql.
# Ordre recommandé par Supabase : rôles, schéma, puis données (déclencheurs
# désactivés pendant l'import des données).
# =============================================================================
set -euo pipefail

fichier="${1:?Indique le fichier de sauvegarde chiffré}"
cible="${2:-${CIBLE:-}}"
[ -n "$cible" ] || { echo "Indique l'URL de la base cible (argument 2 ou variable CIBLE)."; exit 1; }
: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY manquante}"
export BACKUP_ENCRYPTION_KEY

echo "La base cible va recevoir le contenu de la sauvegarde :"
echo "  fichier : $fichier"
echo "  cible   : ${cible##*@} (identifiants masqués)"
if [ "${CONFIRMER:-}" != "oui" ]; then
  read -r -p "Tape « restaurer » pour confirmer : " reponse
  if [ "$reponse" != "restaurer" ]; then
    echo "Annulé."
    exit 1
  fi
fi

dossier=$(mktemp -d)
trap 'rm -rf "$dossier"' EXIT

openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_ENCRYPTION_KEY -in "$fichier" | tar -xzf - -C "$dossier"

psql "$cible" --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$dossier/roles.sql" \
  --file "$dossier/schema.sql" \
  --command "SET session_replication_role = replica" \
  --file "$dossier/data.sql"

echo "Restauration terminée."
