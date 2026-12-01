# n8n — workflows de l'équipe (facultatifs)

n8n tourne en local sur le PC de Maxim, avec Docker. Il sert uniquement le travail de l'équipe :
**le produit ne dépend jamais de n8n** (tout ce qui est nécessaire tourne dans Supabase, Vercel et GitHub Actions).

| Workflow | Quand | Ce qu'il fait |
|---|---|---|
| `rapport-hebdo-rat.json` | lundi 9 h | `GET /api/ops/stats` → récapitulatif Discord, comparé aux seuils du RAT |
| `invitation-pros.json` | toutes les 15 min | Google Sheets « Pros à inviter » → `POST /api/ops/inviter-pro` pour chaque ligne « accord donné » non invitée → ligne marquée « invitée » |
| `moderation.json` | toutes les 15 min | `GET /api/ops/signalements-ouverts` → résumé Discord avec les liens à vérifier |
| `relance-equipe.json` | chaque jour 10 h | `GET /api/ops/projets-sans-conseil` → projets sans conseil depuis 48 h et pros du même domaine à relancer |

## Installation en 5 étapes

1. **Créer `automations/n8n/.env`** (jamais commité, ignoré par `.env*`) :
   ```
   PORTE_URL=https://<projet>.vercel.app
   OPS_SECRET=<même valeur que dans .env.local>
   DISCORD_WEBHOOK_URL=<webhook du salon #alertes>
   SHEET_PROS_ID=<identifiant de la feuille Google « Pros à inviter »>
   ```
2. **Démarrer n8n** : `cd automations/n8n && docker compose up -d`, puis ouvrir http://localhost:5678 et créer le compte propriétaire local.
3. **Importer les 4 workflows** : menu *Workflows > Import from File*, un fichier à la fois depuis `workflows/`
   (ou `docker exec porte-n8n n8n import:workflow --separate --input=/chemin` après copie dans le conteneur).
4. **Autoriser Google Sheets (seule étape manuelle, faite une fois par Maxim)** : ouvrir `invitation-pros`,
   nœuds Google Sheets → *Create new credential* → « Sign in with Google ». C'est la seule exception à l'automatisme.
   La feuille contient les colonnes : `prenom`, `email`, `entreprise`, `poste`, `domaines` (séparés par des virgules),
   `accord_donne` (OUI/NON), `statut` (vide puis « invitée »).
5. **Activer les workflows** (interrupteur *Active* en haut à droite de chacun).

## Règles

- Un pro n'est invité **que si l'équipe a obtenu son accord avant** (colonne `accord_donne = OUI`).
- Les routes `/api/ops/*` ne renvoient que des chiffres et des identifiants techniques (sauf l'invitation).
- Rien de personnel n'est posté sur Discord : chiffres, identifiants, liens vers l'app.
- Les secrets sont lus dans les variables d'environnement (`{{ $env.OPS_SECRET }}`), jamais écrits dans les workflows.
- n8n s'arrête quand le PC est éteint : c'est attendu, le produit continue de fonctionner.
