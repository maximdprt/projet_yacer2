# porte — V1 du réseau des juniors tech

> Nom de code `porte`. Le nom de l'app n'est pas encore choisi : il s'affiche « [Nom] » (variable `NEXT_PUBLIC_APP_NAME`).
>
> **Un projet relu. Une porte qui peut s'ouvrir.** Les juniors publient leurs projets (toujours avec le lien GitHub),
> des pros en poste les relisent et les conseillent, et un pro convaincu recommande le junior ou lui propose un échange.

Cadrage complet : [`docs/PROMPT_V1.md`](docs/PROMPT_V1.md) · Décisions : [`DECISIONS.md`](DECISIONS.md) ·
Automatisations : [`docs/automatisations.md`](docs/automatisations.md)

## Installation en 5 commandes

```bash
git clone https://github.com/maximdprt/projet_yacer2.git porte && cd porte
npm install
cp .env.example .env.local        # puis remplir (voir ci-dessous)
npx supabase db push              # applique les migrations sur le projet Supabase lié (supabase link)
npm run dev                       # http://localhost:3000
```

Données de démo : exécuter `supabase/seed.sql` (éditeur SQL Supabase ou `npx supabase db reset` en local).
Les supprimer : `npm run demo:purge`.

## Variables d'environnement

Toutes sont listées dans [`.env.example`](.env.example). `.env.local` n'est jamais commité.

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_SITE_URL` | Nom affiché, URL publique (liens des e-mails, redirections) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client Supabase (clé publique, protégée par la RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Serveur uniquement** : worker, routes ops, scripts |
| `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | Migrations et sauvegardes |
| `IA_FOURNISSEUR`, `MISTRAL_API_KEY`, `MISTRAL_MODEL`, `SUMMARY_DAILY_LIMIT` | Résumé IA (offre gratuite Mistral) |
| `GITHUB_TOKEN` | Jeton en lecture seule, dépôts publics |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `EMAIL_DAILY_LIMIT` | Gmail (mot de passe d'application) |
| `CONTACT_EMAIL` | Adresse de contact affichée dans les pages légales |
| `DISCORD_WEBHOOK_URL` | Alertes de l'équipe (aucune donnée personnelle) |
| `WORKER_SECRET`, `OPS_SECRET`, `BACKUP_ENCRYPTION_KEY` | Secrets internes : `openssl rand -hex 32` |

## Architecture en 10 lignes

1. **Next.js 16** (App Router, TypeScript strict) sur **Vercel Hobby** ; Tailwind v4, composants maison façon shadcn, Lucide, Inter.
2. **Supabase** (région UE) : Postgres, Auth par lien magique, Realtime, Storage (preuves seulement), pg_cron, pg_net, Vault.
3. Le schéma vit dans `supabase/migrations/` (une migration par étape) ; **RLS sur chaque table**, droits par colonne pour les données privées.
4. Les règles métier critiques sont en SQL (`peut_ouvrir_porte`, `peut_ecrire`, `talents`, `repondre_transmission`…).
5. Lectures dans les Server Components (client avec les droits du membre), écritures dans les Server Actions (`lib/actions/`, validation Zod).
6. **Une seule file de tâches** (`taches`) remplie par des triggers SQL ; le **worker** `/api/worker` la traite chaque minute.
7. Un gestionnaire par type de tâche dans `lib/taches/` : e-mail, résumé IA, digest, purge, alertes, statistiques.
8. L'IA passe par l'interface `FournisseurIA` (`lib/ia/`) ; seul usage : le résumé descriptif d'un dépôt public.
9. E-mails : gabarits React Email + Nodemailer sur SMTP Gmail ; alertes équipe : webhook Discord.
10. GitHub Actions pour la CI, les migrations, le smoke test, les sauvegardes chiffrées et la surveillance ; n8n en option pour l'équipe.

## Automatisations

Détail et schéma : [`docs/automatisations.md`](docs/automatisations.md).

- **Supabase Cron** : worker chaque minute, digest des pros (17 h UTC), statistiques du RAT (6 h), relance des projets
  sans conseil (chaque heure), conservation + prévenance d'inactivité (3 h).
- **GitHub Actions** : `ci.yml`, `migrations.yml`, `smoke.yml`, `sauvegarde.yml`, `surveillance.yml`, Dependabot.
- **n8n** (facultatif) : rapport hebdo du RAT, invitations des pros depuis Google Sheets, modération, relance équipe.
  Voir [`automations/n8n/README.md`](automations/n8n/README.md).

## Déploiement

1. **Supabase** : créer un projet en région UE (Paris `eu-west-3` ou Francfort `eu-central-1`), puis
   `npx supabase link --project-ref <ref>` et `npx supabase db push`.
2. **Vault** (éditeur SQL, une fois) :
   `select vault.create_secret('<URL du site>', 'site_url'); select vault.create_secret('<WORKER_SECRET>', 'worker_secret');`
3. **Auth** : URL du site et redirections (`http://localhost:3000/auth/callback`, `https://*.vercel.app/auth/callback`,
   URL de production), SMTP Gmail, gabarits français de `supabase/templates/`.
4. **Vercel** : importer le dépôt, puis `bash scripts/configurer-secrets.sh` pousse les variables de `.env.local`
   vers Vercel et vers les secrets GitHub Actions sans les afficher.
5. **GitHub** : protéger `main` (la CI doit passer). Les migrations partent ensuite automatiquement (`migrations.yml`).
6. **Smoke test** : `npm i -D @playwright/test && npx playwright install chromium` (pas encore dans `package.json`),
   puis `PLAYWRIGHT_BASE_URL=<url> npx playwright test tests/smoke`.

## Restauration d'une sauvegarde

Les sauvegardes hebdomadaires sont des artefacts privés de `sauvegarde.yml` (conservés 56 jours), chiffrés avec
`BACKUP_ENCRYPTION_KEY`.

```bash
# 1. Télécharger l'artefact (onglet Actions > Sauvegarde > Artifacts, ou gh run download)
gh run download <id-du-run> -n sauvegarde-chiffree
# 2. Déchiffrer et restaurer vers une base cible (demande une confirmation)
BACKUP_ENCRYPTION_KEY=... bash scripts/restaurer.sh sauvegarde-AAAAMMJJ.sql.gz.enc "postgresql://postgres:...@localhost:54322/postgres"
```

Sauvegarde manuelle locale : `bash scripts/sauvegarde.sh` (même format).

## Limites des offres gratuites (coût actuel : 0 €)

| Service | Limite à respecter | Ce qui deviendra payant |
|---|---|---|
| Vercel Hobby | **Usage non commercial** ; tâches Vercel limitées (on planifie dans Supabase) | Offre Pro dès que l'on fait payer écoles ou entreprises |
| Supabase Free | 500 Mo de base, 1 Go de fichiers, **pause après 7 jours sans activité** (évitée par le worker chaque minute + `surveillance.yml`), **pas de sauvegarde automatique** (faites par nous) | Offre Pro : sauvegardes quotidiennes, pas de pause, plus de volume |
| Gmail | Environ 500 destinataires par jour → `EMAIL_DAILY_LIMIT=400` | Service d'envoi transactionnel + nom de domaine |
| Mistral (gratuit) | Débit d'environ 1 requête/s → résumés traités un par un, `SUMMARY_DAILY_LIMIT=200` | Offre payante si le volume augmente |
| API GitHub | 5 000 requêtes/heure avec jeton | — |
| GitHub Actions | 2 000 minutes/mois sur un dépôt privé (illimité sur un dépôt public) | Minutes supplémentaires si dépôt privé |
| n8n Community | Gratuit en auto-hébergement interne ; ne tourne que quand le PC est allumé | Hébergement serveur si l'équipe en dépend |
| Adresse `*.vercel.app` | — | Nom de domaine |

## Ce qui a été fait avec l'IA

Le code de ce dépôt a été produit par des agents **Claude Code** à partir du cadrage humain (`docs/PROMPT_V1.md`,
méthode 10/80/10 : cadrage humain, production par les agents, vérification). L'équipe d'agents est décrite dans
`.claude/agents/` (architecte BDD, dev back, dev front, testeur, auditeur indépendant, ops). Les décisions et leur
auteur (humain ou agent) sont dans `DECISIONS.md`. Le code est ensuite relu et validé par le CTO.

À la demande du CTO, cette première version a été écrite **sans exécuter les tests ni l'audit automatique** :
ces vérifications restent à faire (voir `RAPPORT_FINAL.md`).

---
Les pages légales et les documents RGPD sont des documents de travail, à faire valider par un juriste avant un lancement commercial.
