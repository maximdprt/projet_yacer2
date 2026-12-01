#!/usr/bin/env bash
# =============================================================================
# Hook Claude Code « Stop » (fin de tâche) : lance `npm run lint` et `npm run typecheck`.
# En cas d'échec, renvoie le code 2 avec le résumé sur stderr pour que Claude corrige,
# sauf si le hook a déjà relancé Claude une fois (stop_hook_active), pour éviter une boucle.
# =============================================================================
set -uo pipefail

entree=$(cat)
deja_actif=$(printf '%s' "$entree" | node -e '
  let d = "";
  process.stdin.on("data", (c) => (d += c));
  process.stdin.on("end", () => {
    try { process.stdout.write(JSON.parse(d)?.stop_hook_active ? "1" : "0"); } catch { process.stdout.write("0"); }
  });
' 2>/dev/null)

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -d node_modules ] || exit 0

erreurs=""
if ! sortie=$(npm run --silent lint 2>&1); then
  erreurs+=$'\n--- npm run lint ---\n'"$(printf '%s' "$sortie" | tail -n 40)"
fi
if ! sortie=$(npm run --silent typecheck 2>&1); then
  erreurs+=$'\n--- npm run typecheck ---\n'"$(printf '%s' "$sortie" | tail -n 40)"
fi

if [ -n "$erreurs" ] && [ "$deja_actif" != "1" ]; then
  echo "Lint ou typecheck en échec, corrige avant de terminer :$erreurs" >&2
  exit 2
fi
exit 0
