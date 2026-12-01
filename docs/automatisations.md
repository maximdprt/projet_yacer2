# Automatisations : le système tourne tout seul

Règle : **tout ce qui est nécessaire au produit tourne dans Supabase, Vercel et GitHub Actions.**
n8n sert seulement le travail de l'équipe et peut être éteint sans rien casser.

## Vue d'ensemble

```mermaid
flowchart LR
  subgraph App["Vercel — Next.js"]
    Pages["Pages et Server Actions"]
    Worker["/api/worker<br/>(WORKER_SECRET)"]
    Ops["/api/ops/*<br/>(OPS_SECRET)"]
  end
  subgraph Supa["Supabase (UE)"]
    Tables["Tables métier<br/>projets, commentaires, portes…"]
    Triggers["Triggers SQL"]
    Taches[("taches<br/>file unique")]
    Cron["pg_cron + pg_net"]
    Vault["Vault<br/>site_url, worker_secret"]
  end
  subgraph Ext["Services externes gratuits"]
    Gmail["Gmail SMTP"]
    Mistral["Mistral AI"]
    GitHub["API GitHub"]
    Discord["Discord #alertes"]
  end
  subgraph GHA["GitHub Actions"]
    CI["ci.yml"]
    Mig["migrations.yml"]
    Smoke["smoke.yml"]
    Sauv["sauvegarde.yml"]
    Surv["surveillance.yml"]
  end
  N8N["n8n (PC de l'équipe)<br/>facultatif"]

  Pages -->|écritures RLS| Tables
  Tables --> Triggers -->|creer_tache| Taches
  Cron -->|chaque minute| Worker
  Cron -->|planifications| Taches
  Vault -.-> Cron
  Worker -->|prendre_taches 10| Taches
  Worker --> Gmail & Mistral & GitHub & Discord
  Surv -->|/api/ops/sante| Ops
  Smoke -->|parcours RAT| Pages
  Mig -->|supabase db push| Supa
  Sauv -->|db dump chiffré| Supa
  N8N -->|GET/POST /api/ops/*| Ops
  N8N --> Discord
```

## A. File de tâches et worker

- **Une seule table `taches`** pour tous les traitements en arrière-plan
  (`email`, `resume_ia`, `digest_pros`, `purge_conservation`, `alerte_equipe`,
  `stats_quotidiennes`, `relance_sans_conseil`, `prevenance_inactivite`, `test`).
- Ajouter un traitement = ajouter un gestionnaire dans `lib/taches/` (et la valeur du type dans la contrainte SQL).
- **Le worker** `/api/worker` (protégé par `WORKER_SECRET`, appelé chaque minute par pg_cron) :
  1. réserve jusqu'à 10 tâches avec `prendre_taches(10)` (`FOR UPDATE SKIP LOCKED` : deux workers ne prennent jamais la même tâche) ;
  2. exécute le gestionnaire de chaque tâche ;
  3. en cas d'échec, retente avec un délai croissant : 1, 5, 15, 60 puis 240 minutes ;
  4. après 5 échecs, passe la tâche en `echec` et crée une tâche `alerte_equipe`.
- Une tâche restée `en_cours` plus de 10 minutes (worker interrompu) est reprise.
- **Idempotence** : `cle_unicite` empêche les doublons (un digest par pro et par jour, une fiche par consentement…).
- **Quotas** : un e-mail au-delà de `EMAIL_DAILY_LIMIT`, ou un résumé au-delà de `SUMMARY_DAILY_LIMIT`, est reporté au lendemain sans compter comme un échec — jamais perdu.

## B. Déclencheurs en base (triggers SQL)

| Événement | Effet |
|---|---|
| Insertion d'un projet, changement de lien GitHub, réactivation du résumé | tâche `resume_ia` |
| Insertion d'un commentaire | notification + `email` (conseil ou réponse), `premier_conseil_at`, `derniere_activite_at` |
| Insertion d'une porte | notification + `email` au junior ; échange → conversation ouverte avec carte « Choisir un créneau » |
| Porte acceptée | notification + `email` au pro |
| Accord de transmission (`repondre_transmission`) | `email` « fiche récapitulative » au pro, **seulement après l'accord** |
| Premier message d'une conversation | notification + `email` |
| Insertion d'un signalement | `alerte_equipe` (identifiants techniques seulement) |
| Validation d'une preuve (`valider_preuve`) | statut `en_alternance` + notification + `email` |
| Insertion d'une invitation | `email` d'invitation (lien Supabase généré par le worker) |

Les préférences e-mail du membre (`prefs_emails`) sont respectées par `notifier()`.
La prévenance d'inactivité est obligatoire (obligation de conservation) et ignore les préférences.

## C. Planifications (Supabase Cron, UTC)

Créées par migration (`etape02` et `etape11`). Les secrets sont lus dans Supabase Vault.

| Nom du job | Planification | Action |
|---|---|---|
| `porte-worker` | `* * * * *` | `pg_net` appelle `/api/worker`. Garde aussi le projet actif (pas de pause après 7 jours) |
| `porte-digest-pros` | `0 17 * * *` (18 h à Paris en hiver) | `planifier_digests()` : une tâche `digest_pros` par pro abonné ayant de nouveaux projets dans ses domaines |
| `porte-stats-quotidiennes` | `0 6 * * *` | tâche `stats_quotidiennes` : chiffres du RAT (`stats_rat()`) postés sur Discord |
| `porte-relance-sans-conseil` | `0 * * * *` | tâche `relance_sans_conseil` : alerte Discord pour chaque projet sans conseil depuis 48 h (l'équipe relance un pro à la main ; aucun e-mail automatique aux pros) |
| `porte-conservation` | `0 3 * * *` | tâches `purge_conservation` + `prevenance_inactivite` (durées de la règle 6) |

Configuration du Vault (une fois, dans l'éditeur SQL de Supabase — ne jamais committer les valeurs) :

```sql
select vault.create_secret('https://<projet>.vercel.app', 'site_url');
select vault.create_secret('<WORKER_SECRET>', 'worker_secret');
```

Vérification : `select jobname, schedule from cron.job order by jobname;` doit renvoyer les 5 jobs.

## D. GitHub Actions

| Workflow | Déclencheur | Ce qu'il fait |
|---|---|---|
| `ci.yml` | chaque push et chaque PR | installation avec cache, lint, typecheck, build, `supabase start` + `supabase test db`, `scripts/verifier-secrets.sh` |
| `migrations.yml` | push sur `main` touchant `supabase/migrations/` | attend la CI, puis `supabase link` + `supabase db push` vers la production |
| `smoke.yml` | `deployment_status` réussi (Vercel) | Playwright contre l'URL déployée ; échec → alerte Discord |
| `sauvegarde.yml` | dimanche 2 h UTC + à la demande | `supabase db dump` (pooler IPv4), chiffrement `openssl` avec `BACKUP_ENCRYPTION_KEY`, artefact privé 56 jours |
| `surveillance.yml` | tous les jours | `/api/ops/sante` (base joignable, file pas bloquée, pas d'échec ancien) ; problème → Discord |
| Dependabot | chaque semaine | mises à jour npm et actions ; la CI valide |

Secrets du dépôt : `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `SUPABASE_DB_URL_POOLER`,
`DISCORD_WEBHOOK_URL`, `BACKUP_ENCRYPTION_KEY`, `OPS_SECRET`, `PRODUCTION_URL` (et `SUPABASE_SERVICE_ROLE_KEY` pour le
parcours complet du smoke test, voir `DECISIONS.md`).

## E. n8n (facultatif, équipe)

Voir `automations/n8n/README.md`. n8n tourne en local (Docker, `127.0.0.1` uniquement) et interroge l'app
par les routes `/api/ops/*` protégées par `OPS_SECRET`. Il n'a pas besoin d'être joignable depuis internet.

| Workflow | Fonctionnement |
|---|---|
| `rapport-hebdo-rat.json` | lundi 9 h : `GET /api/ops/stats` → récapitulatif Discord avec comparaison aux seuils du RAT |
| `invitation-pros.json` | toutes les 15 min : feuille Google Sheets « Pros à inviter », lignes « accord donné » non invitées → `POST /api/ops/inviter-pro` → ligne marquée « invitée » |
| `moderation.json` | toutes les 15 min : `GET /api/ops/signalements-ouverts` → résumé Discord |
| `relance-equipe.json` | chaque jour 10 h : `GET /api/ops/projets-sans-conseil` → liste Discord des projets à relancer |

Les routes `/api/ops/*` ne renvoient que des chiffres et des identifiants techniques, sauf l'invitation des pros.
