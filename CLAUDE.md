# CLAUDE.md — projet `porte` (V1 du réseau des juniors tech)

Cadrage complet : `docs/PROMPT_V1.md` (source de vérité). Décisions : `DECISIONS.md`.
Nom de l'app pas encore choisi : toujours `APP_NAME` (`lib/config.ts`), affiché « [Nom] ».

## Stack
- Next.js 16 (App Router, TypeScript strict, Turbopack). **Lire `node_modules/next/dist/docs/` avant d'utiliser une API Next.**
  - `middleware` s'appelle désormais `proxy.ts` ; `params`, `searchParams`, `cookies()` sont **asynchrones** (`await`).
- Tailwind CSS v4 (jetons dans `app/globals.css`), composants maison façon shadcn dans `components/ui/`, icônes Lucide, police Inter.
- Supabase (UE) : base, Auth (lien magique), Realtime, Storage, pg_cron + pg_net, Vault.
- Zod 4 (validation serveur), Nodemailer (SMTP Gmail), React Email, Mistral (`fetch`, pas de SDK).

## Règles absolues (résumé — détail section 3 du cadrage)
- RLS sur chaque table. Clé `service_role` uniquement côté serveur (`lib/supabase/admin.ts`, `import "server-only"`).
- Jamais de secret commité ni affiché. Les secrets vivent dans `.env.local`, Vercel, GitHub Actions, Supabase Vault.
- Aucun envoi au clic du pro (L1) : la transmission passe par `repondre_transmission()` après accord du junior.
- Aucune IA pour trier, noter, filtrer ou choisir des juniors (L2). L'IA fait UN résumé descriptif du dépôt.
- L'IA ne reçoit aucune donnée personnelle : contenu du dépôt public + « Ce que j'ai fait moi-même » seulement.
- Gratuit pour le junior, aucun boost, aucun paiement aux pros (L3). Filtres professionnels uniquement.
- Textes utilisateur affichés en texte brut (`whitespace-pre-wrap`), jamais `dangerouslySetInnerHTML`.
- Bouton « Signaler » partout (`components/signaler.tsx`).
- Sous chaque champ libre : `<RappelSensible />` (« N'indique pas de données sensibles. »).

## Conventions de code
- Code et commentaires **en français**, simples et lisibles (le CTO doit pouvoir l'expliquer au jury).
- Noms SQL en français sans accents. Migrations : `supabase/migrations/2026120100XX00_etapeNN_*.sql`.
- Lectures : Server Components avec `creerClientServeur()` (`lib/supabase/serveur.ts`).
- Écritures : Server Actions dans `lib/actions/*.ts` (`"use server"`), validées par Zod (`lib/validation/`),
  renvoyant `ResultatAction` (`lib/types.ts`), puis `revalidatePath`.
- Temps réel et petites interactions : composants client avec `creerClientNavigateur()`.
- Formulaires client : `useActionState` (React 19) ou `useTransition` + action.
- Profils : ne jamais faire `select("*")` sur `profils` (droits par colonne). Utiliser `SELECT_AUTEUR`
  (`lib/requetes.ts`), la vue `profils_publics`, ou `rpc("mon_profil")` pour soi. CV : `rpc("cv_url_de")`.
- Projets en carte : `SELECT_PROJET` + `completerProjets()` → `ProjetAvecAuteur`.
- Rien n'est envoyé directement depuis une page : e-mails et traitements lourds = triggers SQL → table `taches` → worker.
- Pas de nouvelle dépendance sans raison notée dans `DECISIONS.md`.

## Design system (section 7 du cadrage)
- Fond `bg-fond`, cartes `Card` (blanches, 12 px, bordure fine). Colonnes : gauche 225 px, centre ~560 px, droite 300 px ; une colonne sur mobile.
- Couleurs : `violet` (principale), `corail` (recommandation), `vert` (échange, succès), `ambre` (badge Pro), `rose` (accents),
  chacune avec `-clair` (fond) et `-texte` (texte sur fond clair). Texte sur fond coloré = teinte `-texte` (contraste AA).
- Inter 400/500, majuscule au premier mot seulement, pilules pour tags et badges, pas de dégradés, pas de mode sombre.
- Accessibilité : focus visible, libellés, `aria-*`, navigation clavier.

## Carte des fichiers
- `supabase/migrations/` schéma complet (étapes 1 à 15), `supabase/seed.sql` démo (`demo = true`).
- `lib/` : `config.ts`, `types.ts`, `constantes.ts`, `utils.ts`, `auth.ts` (`exigerProfil`, `getMonProfil`),
  `requetes.ts`, `supabase/`, `actions/`, `validation/`, `regles/` (fonctions pures), `taches/` (un gestionnaire
  par type), `ia/` (`FournisseurIA` + `mistral.ts`), `github.ts`, `emails/`, `discord.ts`, `notifications.ts`.
- `app/(public)` accueil, `/u/[pseudo]`, `/p/[id]`, pages légales · `app/(auth)` connexion, inscription, `/auth/callback`
  · `app/(app)` fil, publier, profil, talents, messages, notifications, reglages, demandes, recherche
  · `app/(ecole)/ecole` · `app/api/worker` · `app/api/ops/*` (protégées par `OPS_SECRET`).
- Composants partagés : `components/ui/*`, `avatar.tsx`, `badges-membre.tsx`, `signaler.tsx`, `bouton-suivre.tsx`,
  `projets/carte-post.tsx`, `messagerie/bouton-ecrire.tsx`, `notifications/cloche.tsx`, `layout/*`.

## Fonctions SQL utiles (appel `supabase.rpc`)
`mon_profil`, `cv_url_de(p)`, `rejoindre_ecole(p_code)`, `marquer_activite`, `fil(p_limite, p_decalage)`,
`juniors_recommandes_semaine`, `pros_a_suivre`, `annonces_alternance`, `peut_ouvrir_porte(p_pro, p_projet)`,
`texte_consentement(p_porte)`, `repondre_transmission(p_porte, p_accorde)`, `talents(p_filtres, p_tri, p_limite, p_decalage)`,
`peut_ecrire(a, b)`, `demarrer_conversation(p_dest, p_contenu)`, `stats_ecole(p_ecole)`, `eleves_ecole(p_ecole)`,
`code_invitation_ecole(e)`, `valider_preuve(p_preuve, p_valider)`, `repondre_annonce(p_preuve, p_accepte)`,
`exporter_mes_donnees`. Service role seulement : `prendre_taches(n)`, `stats_rat`, `sante_file`,
`purger_conservation`, `prevenir_inactivite`, `nb_resumes_aujourdhui`, `transmission_accordee`, `purger_demo`.

## Commandes
`npm run dev` · `npm run lint` · `npm run typecheck` · `npm run admin -- <commande>` · `npm run demo:purge`
· `npx supabase db push` (migrations) · `npx supabase test db` (pgTAP, quand Docker est disponible).

## Agents (`.claude/agents/`)
architecte-bdd, dev-back, dev-front, testeur, auditeur (lecture seule, indépendant), ops.
Chacun lit ce fichier d'abord, n'affiche ni ne commite aucun secret, et note ses décisions dans `DECISIONS.md`.
