# Automatisations : le système tourne tout seul

Règle : **tout tourne dans Supabase, Vercel et GitHub Actions, gratuitement.** Pas de Discord, pas de n8n,
pas de Docker local, aucune IA. Les alertes de l'équipe partent par e-mail à `CONTACT_EMAIL`, et GitHub envoie
automatiquement un e-mail quand un workflow échoue.

## Vue d'ensemble

```mermaid
flowchart LR
  subgraph App["Vercel — Next.js"]
    Pages["Pages et Server Actions"]
    Worker["/api/worker<br/>(WORKER_SECRET)"]
    Ops["/api/ops/sante · stats · inviter-pro<br/>(OPS_SECRET)"]
  end
  subgraph Supa["Supabase (UE)"]
    Tables["Tables métier<br/>projets, commentaires, portes, messages…"]
    Triggers["Triggers SQL"]
    Taches[("taches<br/>file unique")]
    Cron["pg_cron + pg_net"]
    Vault["Vault<br/>site_url, worker_secret"]
    RT["Realtime<br/>changements · Presence · Broadcast"]
  end
  Gmail["Gmail SMTP<br/>membres + CONTACT_EMAIL"]
  subgraph GHA["GitHub Actions"]
    CI["ci.yml"]
    Mig["migrations.yml"]
    Smoke["smoke.yml"]
    Sauv["sauvegarde.yml"]
    Surv["surveillance.yml"]
  end

  Pages -->|écritures RLS| Tables
  Tables --> Triggers -->|creer_tache| Taches
  Tables --> RT --> Pages
  Cron -->|chaque minute| Worker
  Cron -->|planifications| Taches
  Vault -.-> Cron
  Worker -->|prendre_taches 10| Taches
  Worker --> Gmail
  Surv -->|/api/ops/sante| Ops
  Smoke -->|parcours RAT + messagerie| Pages
  Mig -->|supabase db push| Supa
  Sauv -->|db dump chiffré + restauration d'essai| Supa
  GHA -.->|échec = e-mail GitHub| Gmail
```

## A. File de tâches et worker

- **Une seule table `taches`** pour tout l'arrière-plan. Ajouter un traitement = ajouter un gestionnaire dans
  `lib/taches/` (et la valeur du type dans la contrainte SQL), rien d'autre.
- Types : `email`, `digest_pros`, `stats_quotidiennes`, `relance_sans_conseil`, `purge_conservation`,
  `prevenance_inactivite`, `alerte_equipe`, `test`.
- **`/api/worker`** (POST, `Authorization: Bearer WORKER_SECRET`), appelé chaque minute par pg_cron :
  1. réserve jusqu'à 10 tâches avec `prendre_taches(10)` (`FOR UPDATE SKIP LOCKED` : deux workers ne prennent jamais la même) ;
  2. exécute chaque gestionnaire, un par un ;
  3. en cas d'échec, nouvelle tentative après **1, 5, 15, 60 puis 240 minutes** ;
  4. après **5 échecs** : statut `echec` et e-mail d'alerte à `CONTACT_EMAIL` (tâche `alerte_equipe`).
- Quota : `EMAIL_DAILY_LIMIT` e-mails par jour (400, sous la limite Gmail d'environ 500). Une tâche bloquée par le
  quota est reportée au lendemain sans consommer de tentative : un e-mail n'est jamais perdu.
- Idempotence : `cle_unicite` empêche les doublons (un digest par pro et par jour, un e-mail de message par
  conversation et par heure, etc.).
- Aucun e-mail n'est envoyé à un profil de démo (`demo = true`).

## B. Déclencheurs en base (triggers)

| Événement | Effet |
|---|---|
| Nouveau commentaire | notification + e-mail à l'auteur du projet (ou à l'auteur du commentaire parent) ; `premier_conseil_at` au premier conseil d'un membre en poste |
| Nouveau like, nouvelle republication | notification dans l'app (onglet « Mes projets »), sans e-mail |
| Nouvelle porte | notification + e-mail au junior ; carte dans la messagerie (« Choisir un créneau » ou « Recommandation reçue ») |
| Réponse du junior (porte acceptée) | notification + e-mail au pro |
| Accord de transmission | e-mail de la **fiche récapitulative** au pro (vérification de l'accord au moment de l'envoi) |
| Nouveau message | e-mail seulement pour le **premier message non lu**, si le destinataire **n'est pas en ligne**, au plus **un par conversation et par heure**, jamais en sourdine |
| Nouveau signalement | alerte e-mail à l'équipe (`alerte_equipe`) |
| Preuve validée | statut `en_alternance` + notification + e-mail à l'élève |
| Nouvelle invitation de pro | e-mail d'invitation (lien magique d'invitation Supabase) |

## C. Supabase Cron (UTC, créées par migration)

Les secrets (URL du site, `WORKER_SECRET`) sont lus dans Supabase Vault (`scripts/configurer-vault.sql`).

| Nom | Planification | Action |
|---|---|---|
| `porte-worker` | `* * * * *` | appelle `/api/worker` ; garde aussi le projet actif (pas de pause après 7 jours) |
| `porte-digest-pros` | `0 17 * * *` | une tâche `digest_pros` par pro abonné qui a de nouveaux projets dans ses domaines (18 h à Paris en hiver) |
| `porte-stats-quotidiennes` | `0 6 * * *` | e-mail à l'équipe avec les chiffres du RAT (`stats_rat()`) et les seuils |
| `porte-relance-sans-conseil` | `0 9 * * *` | e-mail à l'équipe avec les projets sans conseil depuis 48 h, pour relancer des pros à la main (aucun e-mail automatique aux pros) |
| `porte-conservation` | `0 3 * * *` | `purge_conservation` (durées de la règle 6) + `prevenance_inactivite` |

Le test pgTAP `supabase/tests/` vérifie que `cron.job` contient bien ces 5 tâches.

## D. GitHub Actions

| Workflow | Déclencheur | Ce qu'il fait |
|---|---|---|
| `ci.yml` | chaque push et PR | détection de secrets, lint, typecheck, Vitest, build ; `supabase start` + `supabase test db` sur le runner |
| `migrations.yml` | push sur `main` touchant `supabase/migrations/` | relance la CI puis `supabase db push` vers la production |
| `smoke.yml` | déploiement Vercel réussi | Playwright : parcours du RAT et messagerie contre l'URL déployée |
| `sauvegarde.yml` | dimanche 2 h UTC + à la demande | `supabase db dump`, chiffrement `openssl` (AES-256, PBKDF2) avec `BACKUP_ENCRYPTION_KEY`, artefact privé 56 jours, puis **restauration d'essai** dans la base locale du runner |
| `surveillance.yml` | chaque jour | `/api/ops/sante` ; échoue en cas de problème (e-mail GitHub) ; filet anti-pause |
| Dependabot | chaque lundi | mises à jour npm et actions ; la CI valide |

Secrets GitHub nécessaires : `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`,
`SUPABASE_DB_URL_POOLER` (sauvegarde, IPv4), `BACKUP_ENCRYPTION_KEY`, `OPS_SECRET`, `PRODUCTION_URL`,
`NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` (comptes de test du smoke test).
Ils sont envoyés par `scripts/configurer-secrets.sh`, sans jamais être affichés.

## E. Routes `/api/ops/*`

Protégées par `Authorization: Bearer OPS_SECRET`. Elles ne renvoient que des chiffres, sauf l'invitation.

| Route | Usage |
|---|---|
| `GET /api/ops/sante` | base joignable, file pas bloquée, pas d'échec de plus de 24 h ; 503 sinon |
| `GET /api/ops/stats` | chiffres du RAT (`stats_rat()`) |
| `POST /api/ops/inviter-pro` | invite un pro (accord obtenu avant) ; badge « Pro vérifié » posé à l'inscription. Aussi : `npm run admin -- inviter-pro` |

## F. Restaurer une sauvegarde

1. Télécharger l'artefact `sauvegarde-chiffree` depuis l'onglet Actions (conservé 56 jours).
2. `BACKUP_ENCRYPTION_KEY=… bash scripts/restauration.sh sauvegarde-AAAAMMJJ.tar.gz.enc "<URL postgres cible>"`
3. Taper « restaurer » pour confirmer. Ordre : rôles, schéma, données (déclencheurs désactivés pendant l'import).
