# CLAUDE.md — projet `porte` (V1 du réseau social des juniors tech)

Cadrage : `docs/PROMPT_V1.md` (source de vérité ; l'ancienne version est `docs/PROMPT_V1_ancien.md`, ne plus la suivre).
Décisions : `DECISIONS.md`. Interface : `docs/interface.md` (équivalence écran par écran avec LinkedIn).
Nom de l'app pas encore choisi : toujours `APP_NAME` (`lib/config.ts`), affiché « [Nom] ».

## Stack
- Next.js 16 (App Router, TypeScript strict). **Lire `node_modules/next/dist/docs/` avant d'utiliser une API Next.**
  `proxy.ts` remplace `middleware.ts` ; `params`, `searchParams`, `cookies()` sont **asynchrones**.
- Tailwind CSS v4 (jetons dans `app/globals.css`), composants façon shadcn (`components/ui/`), Lucide,
  **Framer Motion** (`MotionConfig reducedMotion="user"` dans `components/fournisseurs/`), **emoji-mart** (vanilla `Picker`),
  Inter + JetBrains Mono (`font-mono`) pour les éléments tech.
- Supabase (UE) : base, Auth (lien magique), Realtime (changements, **Presence**, **Broadcast**), Storage, pg_cron + pg_net, Vault.
- Zod 4, Nodemailer (SMTP Gmail), React Email. Tests : Vitest, pgTAP, Playwright.

## Règles absolues (détail : section 3 du cadrage)
- **Aucune IA dans l'app.** Pas de Discord, pas de n8n, pas de jeton ni d'appel à l'API GitHub : GitHub = des liens,
  on vérifie seulement le format `https://github.com/<owner>/<repo>`.
- Alertes de l'équipe = e-mail à `CONTACT_EMAIL` (par la file de tâches).
- RLS sur chaque table. Clé `service_role` uniquement côté serveur (`lib/supabase/admin.ts`, `import "server-only"`).
- Jamais de secret commité ni affiché.
- Aucun envoi au clic du pro : la transmission passe par `repondre_transmission()` après accord du junior.
- Gratuit pour le junior, aucun boost, aucun paiement aux pros. Filtres professionnels uniquement.
- Textes utilisateur en texte brut (`whitespace-pre-wrap`), jamais `dangerouslySetInnerHTML`.
- Bouton Signaler sur posts, commentaires, profils, messages (`components/signaler.tsx`).

## Conventions de code
- Code et commentaires **en français**, simples (le CTO doit pouvoir l'expliquer au jury).
- SQL en français sans accents ; migrations `supabase/migrations/2026120100XX00_etapeNN_*.sql` (étapes du cadrage).
- Lectures : Server Components + `creerClientServeur()`. Écritures : Server Actions `lib/actions/*.ts` (`"use server"`),
  Zod (`lib/validation/`), retour `ResultatAction` (`lib/types.ts`), puis `revalidatePath`.
- Temps réel : composants client + `creerClientNavigateur()` ; utilitaires dans `lib/realtime/`.
- Profils : jamais `select("*")` sur `profils` (droits par colonne). `SELECT_AUTEUR` (`lib/requetes.ts`), vue
  `profils_publics`, ou `rpc("mon_profil")`. CV : `rpc("cv_url_de")`.
- Posts : `SELECT_PROJET` + `completerProjets()` → `ProjetAvecAuteur` (compteurs, aime, enregistre, republie).
- Rien n'est envoyé depuis une page : triggers SQL → table `taches` → worker `/api/worker`.
- Pas de nouvelle dépendance sans ligne dans `DECISIONS.md`.

## Interface (section 6 du cadrage)
- Structure LinkedIn : un utilisateur de LinkedIn trouve chaque chose au même endroit sans réfléchir.
- Fond `bg-fond` (#F4F2EE), cartes `Card` blanches à 16 px. Colonnes du fil : 225 / ~555 / 300 px ; mobile : une colonne
  + barre d'onglets en bas (`components/layout/barre-onglets-mobile.tsx`).
- Avatar (`components/avatar.tsx`) : `statut` → anneau (violet en recherche, vert d'eau en alternance, ambre pro),
  `presence` → point vert (en ligne) ou anneau vert (actif < 15 min).
- Couleurs : `violet`, `corail` (recommandation), `vert` (échange, succès), `ambre` (pro), `rose` (accents), chacune
  `-clair` / `-texte` ; `terminal*` pour la carte GitHub ; `alerte` pour les pastilles. Texte sur fond coloré = `-texte`.
- Micro-animations Framer Motion, toasts (`useToast()` de `components/ui/toast.tsx`), squelettes (`.squelette`),
  états vides encourageants. Pas de stories, pas de défilement infini (« Voir plus »). AA, focus visible, clavier.

## Routes
`app/(public)` : `/`, `/in/[pseudo]`, `/projet/[id]`, `/rejoindre/[code]`, pages légales ·
`app/(auth)` : `/connexion`, `/inscription`, `/auth/callback`, `/auth/confirm` ·
`app/(app)` : `/fil`, `/reseau`, `/talents`, `/messagerie`, `/notifications`, `/demandes`, `/reglages`, `/profil/modifier`, `/recherche` ·
`app/(ecole)/ecole` · `app/api/worker` · `app/api/ops/{sante,stats,inviter-pro}` (OPS_SECRET) · `app/api/export`.

## Composants partagés (contrats)
`CartePost({ projet, moi, republiePar?, suitAuteur? })` (`components/post/carte-post.tsx`) ·
`CarteGithub({ url, compacte? })` (`components/post/carte-github.tsx`) ·
`BoutonSuivre({ suiviId, suitDeja, connecte })` (`components/bouton-suivre.tsx`) ·
`BoutonSignaler({ cibleType, cibleId, className })` (`components/signaler.tsx`) ·
`BoutonMessage({ destId, peutEcrire })` (`components/messagerie/bouton-message.tsx`, ouvre une fenêtre ancrée) ·
`PanneauMessagerie({ moi })` (`components/messagerie/panneau-ancre.tsx`) · `Cloche({ profilId, nonLues })`.

## Fonctions SQL (appel `supabase.rpc`)
`mon_profil`, `cv_url_de`, `rejoindre_ecole`, `marquer_activite`, `marquer_en_ligne`, `presences(p_ids)`, `compter_vue_profil`,
`fil(p_limite, p_decalage)` → (projet_id, republie_par, republication_commentaire, date_fil), `juniors_recommandes_semaine`,
`suggestions_reseau(p_limite)`, `peut_ouvrir_porte`, `texte_consentement`, `repondre_transmission`, `talents`,
`peut_ecrire(a, b)`, `ouvrir_ou_trouver_conversation(a, b)`, `contacts_possibles(p_recherche)`, `nb_conversations_non_lues`,
vue `conversations_liste`, `stats_ecole`, `eleves_ecole`, `code_invitation_ecole`, `valider_preuve`, `repondre_annonce`,
`annonces_alternance`, `exporter_mes_donnees`. Service role : `prendre_taches`, `stats_rat`, `sante_file`,
`purger_conservation`, `prevenir_inactivite`, `transmission_accordee`, `expirer_invitations`, `purger_demo`.

## Commandes
`npm run dev` · `lint` · `typecheck` · `test` (Vitest) · `npm run admin -- <commande>` · `demo:purge` ·
`npx supabase db push` · `npx supabase test db` (en CI, pas de Docker local).

## Agents (`.claude/agents/`)
architecte-bdd, dev-back, dev-front, testeur, auditeur (lecture seule, indépendant), ops. Chacun lit ce fichier
d'abord, n'affiche ni ne commite aucun secret, et note ses décisions dans `DECISIONS.md`.
