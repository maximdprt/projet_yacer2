# porte — V1 du réseau social des juniors tech

> Nom de l'app pas encore choisi : l'interface affiche « [Nom] » (variable `NEXT_PUBLIC_APP_NAME`).
> Promesse : **« Un projet relu. Une porte qui peut s'ouvrir. »**

Un réseau social qui reprend l'interface de LinkedIn, réservé à la tech, en plus tech et plus chaleureux. Les juniors
publient leurs projets (toujours avec le lien GitHub), des pros en poste les relisent et commentent, et un pro convaincu
**recommande** le junior ou lui **propose un échange**. La recommandation est attachée à une preuve relue.
**Aucune IA dans l'app.** Gratuit pour les juniors, toujours. Cadrage complet : [`docs/PROMPT_V1.md`](docs/PROMPT_V1.md).

## Installation

Prérequis : Node.js 20.9 ou plus récent. Pas de Docker local : les tests de base tournent en CI.

```bash
git clone <url-du-depot> porte && cd porte
npm install
cp .env.example .env.local        # puis remplir (voir ci-dessous) ; secrets aléatoires : openssl rand -hex 32
npx supabase link --project-ref <ref> && npx supabase db push   # applique les migrations sur le projet Supabase (UE)
npm run dev                        # http://localhost:3000
```

Données de démo : exécuter `supabase/seed.sql` dans l'éditeur SQL de Supabase. Pour se connecter à un compte de démo
(adresses `@demo.example.com`, qui ne reçoivent aucun e-mail) : `npm run admin -- lien-connexion <email>`.
Suppression : `npm run demo:purge`.

Autres commandes : `npm run lint`, `npm run typecheck`, `npm test` (Vitest), `npm run test:e2e` (Playwright,
`npx playwright install chromium` la première fois), `npm run admin -- <commande>` (`verifier-pro`, `inviter-pro`,
`ajouter-admin-ecole`, `traiter-signalement`, `purger-demo`).

## Variables d'environnement

Modèle : [`.env.example`](.env.example). Le fichier `.env.local` n'est jamais commité.

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_SITE_URL` | Nom affiché, URL publique (liens des e-mails, redirections) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Projet Supabase (clé publique, protégée par la RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Serveur uniquement** (worker, routes ops, scripts) — jamais dans `NEXT_PUBLIC_*` |
| `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | CLI Supabase (migrations) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Gmail, mot de passe d'application ([lien](https://myaccount.google.com/apppasswords), validation en deux étapes requise) |
| `EMAIL_DAILY_LIMIT` | Plafond quotidien d'e-mails (400, sous la limite Gmail d'environ 500) |
| `CONTACT_EMAIL` | Adresse de l'équipe : alertes, chiffres du RAT, signalements, relances ; contact RGPD |
| `WORKER_SECRET`, `OPS_SECRET`, `BACKUP_ENCRYPTION_KEY` | Secrets internes (`openssl rand -hex 32`) |

## Architecture

1. **Next.js 16** (App Router, TypeScript strict, Server Actions) sur **Vercel Hobby** ; `proxy.ts` rafraîchit la session.
2. **Supabase (UE)** : Postgres, Auth par lien magique, Realtime (changements, Presence, Broadcast), Storage (preuves), Vault.
3. **RLS sur chaque table** ; droits par colonne sur `profils` ; vues `profils_publics`, `projets_publics`, `conversations_liste`.
4. Lectures en Server Components, écritures en Server Actions validées par **Zod** (`lib/actions/`, `lib/validation/`).
5. Interface façon LinkedIn ([`docs/interface.md`](docs/interface.md)) : Tailwind, composants façon shadcn, Lucide,
   **Framer Motion**, **emoji-mart**, Inter + JetBrains Mono.
6. **Messagerie** comme LinkedIn : panneau ancré, fenêtres, page `/messagerie`, présence, « écrit… », « Vu », réactions.
7. Une **file de tâches unique** (`taches`) alimentée par des triggers SQL, vidée chaque minute par `/api/worker`.
8. **Supabase Cron** : worker, digest des pros, chiffres du RAT, relance, purge (5 planifications).
9. E-mails : gabarits React Email + Nodemailer sur SMTP Gmail ; alertes de l'équipe par e-mail à `CONTACT_EMAIL`.
10. **GitHub Actions** : CI, migrations, smoke test, sauvegardes chiffrées, surveillance ; GitHub = liens seulement (aucun jeton).

## Automatisations

Détail et schéma : [`docs/automatisations.md`](docs/automatisations.md).

- **Triggers** : commentaire, like, republication, porte, consentement, message, signalement, preuve, invitation →
  notification et/ou tâche `email`.
- **Worker** `/api/worker` : 10 tâches à la fois, nouvelles tentatives à 1, 5, 15, 60, 240 min, alerte e-mail après 5 échecs.
- **Cron** : `* * * * *` worker · `0 17 * * *` digest · `0 6 * * *` chiffres du RAT · `0 9 * * *` relance · `0 3 * * *` purge.
- **GitHub Actions** : `ci.yml`, `migrations.yml`, `smoke.yml`, `sauvegarde.yml`, `surveillance.yml`, Dependabot.

## Déploiement

1. **Supabase** (région UE) : `npx supabase link` puis `npx supabase db push` ; exécuter `scripts/configurer-vault.sql`
   (URL du site + `WORKER_SECRET`, sans committer la version remplie) ; Auth : URL du site et de redirection
   (`/auth/callback`, `/auth/confirm`), gabarits français de `supabase/templates/`, SMTP Gmail ; vérifier les conseillers.
2. **Vercel** : lier le dépôt, puis `bash scripts/configurer-secrets.sh --vercel` (aucune valeur affichée) ;
   chaque push sur `main` déploie automatiquement.
3. **GitHub Actions** : `bash scripts/configurer-secrets.sh --github` (dont `SUPABASE_ACCESS_TOKEN`,
   `SUPABASE_DB_URL_POOLER`, `PRODUCTION_URL`) ; protéger `main` par la CI.
4. **Démo** : `supabase/seed.sql`.

## Restauration d'une sauvegarde

```bash
# 1. Télécharger l'artefact « sauvegarde-chiffree » (onglet Actions > Sauvegarde, conservé 56 jours)
gh run download --name sauvegarde-chiffree
# 2. Déchiffrer et restaurer vers une base cible (demande une confirmation)
BACKUP_ENCRYPTION_KEY=... bash scripts/restauration.sh sauvegarde-AAAAMMJJ.tar.gz.enc "postgresql://..."
```

Ordre : rôles, schéma, puis données (déclencheurs désactivés pendant l'import). Le workflow `sauvegarde.yml`
refait cette restauration chaque semaine dans une base Supabase locale du runner, pour prouver qu'elle fonctionne.

## Limites des offres gratuites (coût actuel : 0 €)

| Service | Limite à respecter | Ce qui deviendra payant |
|---|---|---|
| Vercel Hobby | Usage **non commercial** ; tâches Vercel limitées à une par jour (on planifie dans Supabase) | Offre Pro dès qu'on fait payer écoles ou entreprises |
| Supabase Free | 500 Mo de base, 1 Go de fichiers, 200 connexions Realtime simultanées, pause après 7 jours sans activité (évitée par le worker chaque minute), pas de sauvegarde automatique | Offre Pro (sauvegardes, plus de connexions, pas de pause) |
| Gmail SMTP | Environ 500 destinataires par jour → `EMAIL_DAILY_LIMIT=400` | Service d'e-mail transactionnel avec nom de domaine |
| GitHub Actions | 2 000 minutes par mois sur un dépôt privé | Minutes supplémentaires si la CI grossit |
| Domaine | Adresse gratuite en `*.vercel.app` | Nom de domaine |

## Ce qui a été fait avec l'IA

Le code de ce dépôt a été produit par des agents Claude Code (architecte-bdd, dev-back, dev-front, testeur, auditeur,
ops ; voir `.claude/agents/`) à partir du cadrage humain [`docs/PROMPT_V1.md`](docs/PROMPT_V1.md), audité
automatiquement par un agent indépendant en lecture seule, puis relu et validé par le CTO. Chaque choix est tracé dans
[`DECISIONS.md`](DECISIONS.md). L'application elle-même n'utilise aucune IA.

---
Documents : [`docs/interface.md`](docs/interface.md) · [`docs/automatisations.md`](docs/automatisations.md) ·
[`docs/rgpd/registre.md`](docs/rgpd/registre.md) · [`docs/rgpd/aipd-pre-analyse.md`](docs/rgpd/aipd-pre-analyse.md) ·
[`RAPPORT_FINAL.md`](RAPPORT_FINAL.md)
