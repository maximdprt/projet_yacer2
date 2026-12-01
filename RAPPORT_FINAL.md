# Rapport final — V1 `porte` (nouveau cadrage, code écrit, non déployé)

> État au 2026-12-01. Cadrage suivi : `docs/PROMPT_V1.md` (copie de `PROMPT_V1_FINAL.md`).
> Sur demande du CTO, le code a été écrit d'un trait **sans boucle de tests, d'audit ni de déploiement**.
> Contrôles effectués : `tsc --noEmit` (0 erreur), `eslint` (0 problème), scan des secrets (aucun).
> Les tests demandés par le cadrage (pgTAP, Vitest, Playwright) sont **écrits mais pas lancés**.

## URL et comptes de démo
- **URL de production** : pas encore (voir « Prochaines actions »).
- **Comptes de démo** (`supabase/seed.sql`, `demo = true`, adresses `@demo.example.com` qui ne reçoivent pas d'e-mail) :
  12 juniors (`lea.martin@…`, `malik.diallo@…`…), 5 pros vérifiés (`karim.brahimi@…`, `julie.mercier@…`, `olivier.dumas@…`,
  `fatou.sow@…`, `pierre.lambert@…`), admin d'école `admin.ecole@demo.example.com` (code `DEMO2026`).
  Connexion : `npm run admin -- lien-connexion <email>` affiche un lien à usage unique.
- Le seed contient 20 projets (vrais dépôts open source, profils fictifs), commentaires, 3 republications,
  3 recommandations, 1 échange et **8 conversations** (👍, posts envoyés, carte « Choisir un créneau », non lus).

## Ce qui a été construit (par étape du plan)
| Étape | Contenu |
|---|---|
| 0 | Next.js 16, Tailwind 4, composants façon shadcn, Framer Motion, emoji-mart, Inter + JetBrains Mono, barre du haut LinkedIn, 6 agents, `ci.yml`, `docs/interface.md` |
| 1 | Lien magique, `profils` + RLS par colonne, inscription en 3 écrans, protection de `pro_verifie` / `en_alternance` |
| 2 | File `taches`, `prendre_taches` (SKIP LOCKED), worker, pg_cron chaque minute (Vault), SMTP Gmail, alertes e-mail à `CONTACT_EMAIL`, `/api/ops/sante` |
| 3 | Projets sans IA ni API GitHub, composeur « Commencer un post », carte de post, carte GitHub façon terminal, `/projet/[id]` |
| 4 | Likes, commentaires sur un niveau, badge Pro, notifications + e-mails, Signaler + alerte |
| 5 | Portes : Recommander, Proposer un échange, `/demandes`, consentement rédigé par la base, fiche après accord, confettis |
| 6 | Messagerie LinkedIn : panneau ancré, 3 fenêtres + bulles, `/messagerie`, temps réel, Presence, « écrit… » (Broadcast), « Vu », réactions, 👍, partage de post, recherche, filtres, archive, sourdine, blocage, envoi optimiste, e-mail selon la règle 7.4 |
| 7 | Profil `/in/[pseudo]` façon LinkedIn (anneau de statut, « Ouvert à », sections, onglets, formation, expérience), `/profil/modifier` |
| 8 | Fil 3 colonnes avec republications, Enregistrer, Envoyer, page Réseau, suggestions à règles publiées |
| 9 | Talents : filtres en pilules, deux tris fixes SQL + TypeScript, aperçu à droite, `/comment-ca-marche` |
| 10 | Notifications avec onglets, pastilles, préférences ; 5 planifications (worker, digest 17 h, RAT 6 h, relance 9 h, purge 3 h) |
| 11 | Espace école, preuves PDF (bucket privé), invitations de pros (`/api/ops/inviter-pro`, `npm run admin -- inviter-pro`) |
| 12 | Barre d'onglets mobile, animations, squelettes, états vides, `prefers-reduced-motion` |
| 13 | Recherche, réglages (statut en ligne, export, suppression), pages légales, RGPD, démo, workflows GitHub |

## Résultats de l'audit
**Non réalisé** (consigne du CTO). Agent prêt : `.claude/agents/auditeur.md`, référence `docs/interface.md`.

## Limites connues
- **Le schéma n'a jamais tourné** : premier `db push` = premier test des 13 migrations et du seed.
- `.claude/settings.json` **non écrit** (refusé en mode automatique) : contenu prêt dans `docs/claude-settings-propose.md`.
- Dépôt `porte-v1` privé avec `main` protégée : non créé (pas d'accès GitHub opérationnel ici ; protection de branche payante sur un dépôt privé GitHub Free).
- « écrit… » passe par un canal Broadcast public (aucun texte de message n'y transite).
- Les sélecteurs Playwright supposent des libellés précis (« Commencer un post », « Recommander », « Écrire un message »…), à vérifier au premier lancement.
- Mentions légales : éditeur et adresse de l'hébergeur à compléter.

## Les 5 prochaines actions
1. **Coller dans `.env.local`** : `SMTP_USER`, `SMTP_PASSWORD` (https://myaccount.google.com/apppasswords), `EMAIL_FROM`, `CONTACT_EMAIL`, `SUPABASE_DB_PASSWORD`.
2. **Relancer Claude Code** dans ce dossier pour charger le serveur MCP Supabase, puis appliquer les migrations, le seed et `scripts/configurer-vault.sql` ; corriger les erreurs SQL ; lancer les conseillers Supabase.
3. **Déployer sur Vercel** avec les variables (`scripts/configurer-secrets.sh`), configurer Auth (URL de redirection, SMTP Gmail, gabarits `supabase/templates/`).
4. **Lancer les tests** (`npm test`, `npx supabase test db` en CI, `npm run test:e2e`) puis l'agent `auditeur`, et corriger.
5. **GitHub** : créer `porte-v1`, secrets Actions (dont `SUPABASE_DB_URL_POOLER`, `PRODUCTION_URL`), créer `.claude/settings.json` à partir de la proposition.
