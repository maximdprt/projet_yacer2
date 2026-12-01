# Réglages Claude Code proposés (à valider par un humain)

L'écriture de `.claude/settings.json` par un agent a été refusée en mode automatique : ce fichier change
les autorisations et les hooks de Claude Code, donc c'est au CTO de le valider et de le créer.

Contenu proposé (section 0.2 du cadrage) :

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": [
      "Bash(npm:*)", "Bash(npx:*)", "Bash(node:*)", "Bash(git:*)", "Bash(gh:*)",
      "Bash(npx supabase:*)", "Bash(vercel:*)", "Bash(openssl:*)"
    ],
    "deny": [
      "Read(~/.ssh/**)", "Read(~/.aws/**)", "Read(~/.config/**)", "Read(~/.docker/**)",
      "Read(../**)", "Edit(../**)", "Write(../**)"
    ]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/scripts/hooks/avant-commit.sh\"" }]
      }
    ]
  }
}
```

- `scripts/hooks/avant-commit.sh` : ne réagit qu'aux commandes contenant `git commit` ; bloque le commit (code 2)
  si `scripts/verifier-secrets.sh --indexes` trouve une clé dans les fichiers ajoutés.
- Les règles `deny` refusent la lecture des dossiers sensibles du dossier personnel (`~/.ssh`, `~/.aws`, …) et de
  tout ce qui est au-dessus du projet (`../**`). On n'utilise pas `Read(~/**)` : le projet est lui-même sous `~`,
  et une règle `deny` l'emporte toujours sur une règle `allow`.
- Test du hook : indexer un fichier contenant un faux jeton `ghp_` suivi de 36 caractères, puis demander un commit :
  il doit être refusé.
