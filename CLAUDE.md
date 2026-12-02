# CLAUDE.md — Sezam, le réseau social des étudiants tech

Cadrage : `docs/PROMPT_SEZAM.md` (source de vérité). Décisions : `DECISIONS.md`. Nom : `APP_NAME` dans `lib/config.ts`,
toujours « sezam » en minuscules dans le texte. Logo (chat-terminal) et mot « SEZAM » : `LogoSezam` et `NomSezam`
(`components/marque.tsx`, fichiers dans `public/marque/`, originaux dans `assets/`).
Ancien code : branches git `archive-sesame` (Sésame de Clément) et `archive-avant-sezam` (clone LinkedIn). Rien dans le dossier.

## Règles
- **Entrée directe, sans écran de connexion** : `proxy.ts` connecte chaque visiteur au compte de démo de Léa (secret serveur
  `DEMO_MOT_DE_PASSE`). Changer de compte : Réglages → « Compte de démonstration » (`lib/actions/demo.ts`). La connexion et
  l'inscription existent mais sont coupées tant que `NEXT_PUBLIC_CONNEXION_ACTIVE` ≠ `1` (`lib/demo.ts`, README).
- Les comptes, profils, posts, expériences, écoles et entreprises **de démo** ne sont pas modifiables par les visiteurs
  (migrations 8, 12, 13) : toute nouvelle table liée à un compte doit suivre la même règle.
- **Tout doit être visible et utilisable** : `npm run dev` puis `npx playwright test tests/captures/` (390 × 844 tactile et 1440 × 900,
  dans `captures/`). `capturer()` échoue s'il y a une erreur console. Regarder les captures, corriger.
- Code et commentaires en français, simples. Une ligne dans `DECISIONS.md` par dépendance ou choix.
- Aucune IA, gratuit pour les candidats, classement = règles publiques (section 6, `/comment-ca-marche`), le recruteur décide.
- API GitHub : seulement depuis le navigateur du visiteur, sans jeton, cache 24 h (`lib/github-client.ts`).
- Communes : geo.api.gouv.fr (`components/champ-commune.tsx`). Jamais de clé dans le code ni dans la conversation.

## Stack
- Next.js 16 (App Router, TS strict). Lire `node_modules/next/dist/docs/` avant une API Next. `proxy.ts` = middleware ;
  `params`, `searchParams`, `cookies()` sont asynchrones. L'emplacement `@modal` (vue plein écran) est dans `app/` (racine).
- Tailwind v4 + shadcn/ui « base-nova » (Base UI : prop `render`, pas `asChild`). `cn` = `@/lib/utils`.
- Framer Motion (gestes), Embla (carrousels), toasts `sonner`, icônes Lucide.
- Supabase distant `kihyhsfmzwljntjnfrhh` (UE), piloté par la CLI (pas de Docker, pas de MCP) :
  `npx supabase@latest db push --remote --yes -p "$SUPABASE_DB_PASSWORD"`, `db query --remote`, `config push` (`supabase/config.jsonc`).
  Données de démo : `node scripts/generer-seed.mjs` puis `npm run demo:charger` (seed + mots de passe secrets).
- Fonctions à privilèges dans le schéma `prive` ; l'app appelle les enveloppes publiques via `supabase.rpc()`.
- Embarquer une table depuis `profils` : préciser la clé (`ecoles!profils_ecole_id_fkey(nom)`), sinon la jointure est ambiguë.
- Production : projet Vercel `sezam`, https://sezam-reseau.vercel.app (relié au dépôt : un push sur `main` déploie).
- Médias de démo statiques dans `public/demo/` (vidéos Mixkit, images générées, avatars DiceBear) ; `medias.chemin` commençant par « / ».

## Accès aux données
- Lectures : Server Components + `creerClientServeur()`. Membre connecté : `getMoi()` / `exigerMoi()` (`lib/auth.ts`).
- Écritures : Server Actions `lib/actions/*.ts` validées par Zod, retour `ResultatAction` (`lib/types.ts`).
- Posts : vue `posts_details` ; fil : `rpc("fil")` ; plein écran : `rpc("suite_regarder")`.
- Profils : `COLONNES_PROFIL` / `COLONNES_AUTEUR`, jamais `*`. Classement : SQL `prive.evaluer()` = `lib/regles/classement.ts`.
- Temps réel (messages, notifications, candidatures) : composants client, `supabase.realtime.setAuth(jeton)` avant de s'abonner.

## Interface (section 4)
- Noir `#0A0A0A`, blanc, gris `gris-50…600` ; **un seul vert** `--accent` (#7FD1AC, vert du logo), texte noir dessus ;
  `text-accent-fonce` (#0F5A3E) pour les petites icônes vertes sur fond clair.
  Cartes coins 14 px, bordure `border-border`, sans ombre. Inter + JetBrains Mono (`font-mono`).
- `OngletsCapsule`, `FiltresLieuSecteur` + `PanneauBas`, `Avatar` (illustration par défaut si pas de photo), `components/badges.tsx`.
- Téléphone : `NavBas` (5 onglets) ; ordinateur : `NavGauche` (240) + colonne centrale (600) + `ColonneDroite` (320).
- Espaces admin : `app/(entreprise)/entreprise/*` et `app/(ecole)/ecole/*` (barre du haut + menu de 220 px).

## Comptes de démo
Léa Martin (étudiante, `/in/lea.martin`), Karim Brahimi (recruteur Ubisoft, `/entreprise`), Camille Durand (admin Eugenia School,
`/ecole`). Mot de passe : secret `DEMO_MOT_DE_PASSE` (jamais affiché).
