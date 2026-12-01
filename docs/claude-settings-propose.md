# Réglages Claude Code proposés (à valider par un humain)

L'agent n'a pas écrit `.claude/settings.json` lui-même : ce fichier change les autorisations
et les hooks de Claude Code, donc c'est au CTO de le valider et de le créer.

Contenu proposé (section 0.2 du cadrage) :

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": [
      "Bash(npm:*)", "Bash(npx:*)", "Bash(node:*)", "Bash(git:*)", "Bash(gh:*)",
      "Bash(supabase:*)", "Bash(vercel:*)", "Bash(docker:*)", "Bash(openssl:*)"
    ],
    "deny": [
      "Read(~/.ssh/**)", "Read(~/.aws/**)", "Read(~/.config/gh/**)", "Read(~/.docker/**)",
      "Read(../**)", "Edit(../**)", "Write(../**)"
    ]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/scripts/hooks/avant-commit.sh\"" }]
      }
    ],
    "Stop": [
      {
        "hooks": [{ "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/scripts/hooks/fin-de-tache.sh\"", "timeout": 300 }]
      }
    ]
  }
}
```

- `scripts/hooks/avant-commit.sh` : bloque un `git commit` (code 2) si `scripts/verifier-secrets.sh --indexes` trouve une clé.
- `scripts/hooks/fin-de-tache.sh` : lance `npm run lint` et `npm run typecheck` en fin de tâche.
- Test du hook : indexer un fichier contenant un faux jeton `ghp_` suivi de 36 caractères, puis demander un commit : il doit être refusé.
