# sezam — le réseau social des étudiants tech

Les étudiants tech publient leurs projets (vidéos, images, lien GitHub), on les découvre dans un fil et en plein écran
façon TikTok, on les suit, on les recommande et on leur écrit. Les entreprises publient leurs offres et traitent les
candidatures ; les écoles suivent leurs élèves. Gratuit pour les candidats, sans IA.

## URL

- **Production** : https://sezam-reseau.vercel.app (l'ancienne adresse https://porte-iota.vercel.app marche aussi)
- **Local** : http://localhost:3000

**Pas d'écran de connexion** : en ouvrant l'app, on arrive directement sur le fil avec le compte de démo de **Léa Martin**
(étudiante en cybersécurité à Lyon). Pour voir les autres points de vue : **Réglages → Compte de démonstration**
(ou le bouton ⇄ en bas à gauche sur ordinateur).

| Compte de démo | Ce qu'on y voit |
|---|---|
| Léa Martin, étudiante (Eugenia School) | Fil, plein écran, profil, recommandations, messagerie, Explorer, Opportunités |
| Karim Brahimi, recruteur chez Ubisoft | Espace entreprise : offres, candidatures classées, recherche de talents |
| Camille Durand, admin d'Eugenia School | Espace école : tableau de bord, élèves, preuves à valider, invitations |

Les comptes de démo sont partagés : on peut publier, aimer, commenter, recommander, écrire et postuler, mais pas
modifier ni supprimer les profils, posts et pages de démo (protégé par la base). Toutes les données de démo sont
fictives ; les entreprises et écoles réelles ont des pages et des offres marquées « de démonstration ».

## Installation en 4 commandes

```bash
npm install
cp .env.example .env.local      # puis remplir (URL et clé publique Supabase, DEMO_MOT_DE_PASSE)
npm run demo:charger            # données de démo sur le projet Supabase lié (CLI Supabase connectée)
npm run dev
```

Vérifications : `npm run typecheck`, `npm run lint`, `npm test` (règles et classement), et
`npx playwright test tests/captures/` (captures 390 et 1440 px de tous les écrans, dans `captures/`).

## Architecture en 10 lignes

1. **Next.js 16** (App Router, TypeScript strict) ; `proxy.ts` rafraîchit la session et ouvre le compte de démo.
2. **Lectures** dans les Server Components, **écritures** dans les Server Actions (`lib/actions/`), validées par **Zod**.
3. **Supabase** (UE) : Postgres avec RLS sur chaque table, Auth, Realtime (messages, « écrit… », notifications, candidatures), Storage.
4. Schéma en migrations `supabase/migrations/…_sezam_00` à `13` ; fonctions à privilèges dans un schéma `prive` non exposé.
5. Interface : Tailwind v4, shadcn/ui, Framer Motion (gestes du plein écran), Embla (carrousels), Lucide ; noir, blanc et un seul vert (celui du logo).
6. Téléphone : barre de 5 onglets en bas ; ordinateur : 3 colonnes (navigation 240, fil 600, profil et entreprises 320).
7. Plein écran façon TikTok : route interceptée `/regarder/[id]`, balayages, double toucher, clavier et molette sur ordinateur.
8. Classement des offres et des candidats : même règle en SQL (`prive.evaluer`) et en TypeScript (`lib/regles/classement.ts`), testée.
9. Espaces admin : `/entreprise` (offres, candidatures, talents, page, recruteurs) et `/ecole` (stats, élèves, à valider, invitations).
10. Médias de démo statiques (`public/demo/`) : vidéos Mixkit, images générées, illustrations DiceBear (CC0) ; scripts dans `scripts/`.

## Le classement (sans IA)

Il sert pour « Faites pour moi », l'ordre des candidatures côté entreprise et la recherche de talents. Uniquement des
critères professionnels, jamais l'âge, le genre, la photo ou l'adresse.

- **Éliminatoire** : type de contrat différent, ou distance au-delà de la mobilité (sauf télétravail ou région acceptée).
- **Points (0 à 100)** : secteur identique 30 (voisin 10) · distance dans le rayon 20 (dégressif) · disponibilité 15 ·
  recommandations dans le secteur 20 × min(1, log10(1 + n) / 3) · activité de moins de 30 jours 10 · profil complet 5.
- Les raisons sont affichées en pastilles, le score n'est jamais montré à l'étudiant, et le recruteur décide toujours seul.
  Détail public : `/comment-ca-marche` (poids lus dans la table `reglages_classement`).

## Activer la connexion et la création de compte

Tout est déjà dans le code (`/connexion`, `/inscription`, choix du type de compte, consentement horodaté). Pour l'ouvrir :

1. Vercel et `.env.local` : `NEXT_PUBLIC_CONNEXION_ACTIVE=1`, puis redéployer.
2. Supabase : `"enable_signup": true` dans `supabase/config.jsonc`, puis `npx supabase@latest config push --yes`.
3. E-mails (confirmation, mot de passe oublié) : le projet Supabase a déjà un SMTP configuré ; pour exiger la confirmation
   de l'adresse, passer `"enable_confirmations": true` dans la même config.

## Déploiement

Le projet Vercel `sezam` est relié au dépôt GitHub : pousser `main` déclenche la production (ou `vercel deploy --prod`).
Variables de production (les seules utilisées par l'app) : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_CONNEXION_ACTIVE`, `DEMO_MOT_DE_PASSE`.

## Règles du produit

Gratuit pour les candidats (pas de boost payant, aucune prime aux recommandations) · aucune IA · RGPD (données dans l'UE,
export JSON et suppression du compte dans les Réglages, aucun cookie publicitaire) · bouton Signaler partout · pages
`/regles`, `/confidentialite`, `/comment-ca-marche`.
