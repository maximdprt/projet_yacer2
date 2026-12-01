# Rapport final — V1 `porte` (code écrit, non déployé)

> État au 2026-12-01. Sur demande du CTO, le code a été écrit **d'un seul trait, sans lancer de tests,
> d'audit indépendant ni de déploiement**. Seuls contrôles effectués : `tsc --noEmit` (0 erreur),
> `eslint` (0 problème), résolution des imports internes, et `scripts/verifier-secrets.sh` (aucun secret).

## URL de production et comptes de démo
- **URL de production** : pas encore (déploiement à faire par le CTO, voir les étapes plus bas).
- **Comptes de démo** (`supabase/seed.sql`, tous `demo = true`, adresses `@demo.example.com` qui ne reçoivent pas d'e-mail) :
  - juniors : `lea.martin@…`, `chloe.bernard@…`, `malik.diallo@…`, etc. (12) ;
  - pros vérifiés : `karim.brahimi@…`, `julie.mercier@…`, `olivier.dumas@…`, `fatou.sow@…`, `pierre.lambert@…` ;
  - admin de l'école démo : `admin.ecole@demo.example.com` (code d'école `DEMO2026`).
  - Connexion à un compte démo : `npm run admin -- lien-connexion <email>` affiche un lien de connexion à usage unique.

## Ce qui a été construit
| Étape | Contenu |
|---|---|
| 0 | Next.js 16 + Tailwind 4 + composants façon shadcn, design system, `proxy.ts` (session Supabase), clients serveur/navigateur/admin, `CLAUDE.md`, `DECISIONS.md`, `.env.example`, 6 sous-agents `.claude/agents/`, `ci.yml` |
| 1 | Lien magique (`/connexion`, `/auth/callback`, `/auth/confirm`), `profils` + RLS par colonne, inscription en 3 écrans (invitation pro préremplie, code d'école), `/u/[pseudo]` |
| 2 | File `taches`, `prendre_taches` (SKIP LOCKED), worker `/api/worker`, pg_cron chaque minute via Vault, alertes Discord, `/api/ops/sante` |
| 3 | Projets (publier, modifier, supprimer), `/p/[id]`, aperçu GitHub, vérification en direct du dépôt public |
| 4 | Résumé IA : `lib/github.ts`, `FournisseurIA` + Mistral, prompt anti-injection, Zod, `journal_ia`, limite quotidienne, choix du junior |
| 5 | Likes, commentaires (un niveau), badge Pro, triggers de notification, tâche `email` (SMTP Gmail), Signaler + alerte |
| 6 | Portes : `peut_ouvrir_porte`, Recommander, Proposer un échange, `/demandes`, consentement rédigé par la base, fiche envoyée après accord seulement, retrait tracé |
| 7 | Profil complet : à propos, compétences, expériences, onglets, CV visible connecté seulement, activité |
| 8 | Abonnements, fil sur 3 colonnes chronologique, pagination, « Juniors recommandés cette semaine » (règle fixe) |
| 9 | Talents : `talents()` SQL + `lib/regles/ordre-talents.ts`, deux tris fixes, `/comment-ca-marche` |
| 10 | Messagerie temps réel, `peut_ecrire`, Bloquer, Signaler, carte « Choisir un créneau » |
| 11 | Cloche et notifications, préférences, 5 planifications pg_cron, `stats_rat()`, conservation |
| 12 | Espace école : lien d'invitation, `stats_ecole`, élèves, preuves PDF (bucket privé), validation → `en_alternance` |
| 13 | Invitations de pros, routes `/api/ops/*` (OPS_SECRET), n8n (docker-compose + 4 workflows JSON) |
| 14 | `migrations.yml`, `smoke.yml`, `sauvegarde.yml` (chiffrée), `surveillance.yml`, Dependabot, scripts de sauvegarde/restauration |
| 15 | Recherche, réglages (export JSON, suppression du compte), pages légales, docs RGPD et IA, données de démo |

## Résultats de l'audit
**Non réalisé** (consigne du CTO). L'agent `auditeur` est prêt dans `.claude/agents/auditeur.md`.

## Limites connues
- **Rien n'a été exécuté contre une vraie base** : les migrations SQL, le seed et les politiques RLS n'ont jamais tourné. Premier `supabase db push` = premier test.
- Aucun test pgTAP, Vitest ni Playwright écrit, hormis un smoke test minimal (`tests/smoke/`).
- `.claude/settings.json` (autorisations + hooks) **n'a pas été écrit** : l'écriture a été refusée en mode automatique. Contenu proposé dans `docs/claude-settings-propose.md`, à créer à la main.
- Le format exact de l'API Mistral et des exports n8n n'a pas été revérifié en ligne.
- Mentions légales : éditeur et adresse de l'hébergeur à compléter. Le règlement (UE) 2026/1744 et le décret 2026-168 sont cités d'après le cadrage, à vérifier par un juriste.
- Vercel Hobby est réservé à un usage non commercial (passage à l'offre payante le jour où on fait payer).

## Les 5 prochaines actions recommandées
1. **Créer le projet Supabase UE** (`eu-west-3`), remplir `.env.local`, puis `npx supabase link` + `npx supabase db push` et corriger les erreurs SQL éventuelles ; exécuter `scripts/configurer-vault.sql` (URL du site + WORKER_SECRET) ; configurer le SMTP Gmail et les gabarits d'Auth.
2. **Charger la démo** (`supabase/seed.sql` dans l'éditeur SQL), déployer sur Vercel avec les variables, puis dérouler le parcours du RAT à la main avec `npm run admin -- lien-connexion`.
3. **Lancer l'audit** (agent `auditeur`) et les conseillers de sécurité et de performance de Supabase ; corriger.
4. **Écrire les tests** prévus par le cadrage : pgTAP par politique RLS, Vitest (égalité de tri SQL/TS, limites), Playwright du parcours du RAT.
5. **Brancher l'automatisation** : secrets GitHub (`scripts/configurer-secrets.sh`, dont `SUPABASE_DB_URL_POOLER`), protection de `main`, `.claude/settings.json`, n8n (`automations/n8n/README.md`).
