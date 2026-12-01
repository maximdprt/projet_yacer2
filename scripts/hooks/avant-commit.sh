#!/usr/bin/env bash
# =============================================================================
# Hook Claude Code « PreToolUse » sur l'outil Bash.
# Reçoit sur stdin le JSON de l'appel d'outil ({"tool_name": "Bash", "tool_input": {"command": "..."}}).
# Si la commande contient `git commit`, lance scripts/verifier-secrets.sh sur les
# fichiers indexés et BLOQUE le commit (code 2 + message sur stderr) si une clé apparaît.
# =============================================================================
set -uo pipefail

entree=$(cat)

# Extrait la commande sans dépendre de jq (node est toujours présent dans le projet).
commande=$(printf '%s' "$entree" | node -e '
  let d = "";
  process.stdin.on("data", (c) => (d += c));
  process.stdin.on("end", () => {
    try { process.stdout.write(String(JSON.parse(d)?.tool_input?.command ?? "")); } catch { process.stdout.write(""); }
  });
' 2>/dev/null)

case "$commande" in
  *"git commit"*) ;;
  *) exit 0 ;;
esac

racine="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
cd "$racine" || exit 0

if ! resultat=$(bash scripts/verifier-secrets.sh --indexes 2>&1); then
  echo "Commit bloqué : une clé semble présente dans les fichiers ajoutés." >&2
  echo "$resultat" >&2
  exit 2
fi
exit 0
