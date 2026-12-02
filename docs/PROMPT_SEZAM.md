# Prompt : construire Sezam, le réseau social des étudiants tech

> À coller tel quel dans Claude Code (ou Cursor), à la racine du dépôt https://github.com/maximdprt/projet_yacer2.
> Auteur : Maxim Duprat (CTO). Équipe : Corentin Ballonad (CEO), Clément Cochod (CFO).
> Nom de l'app : **Sezam** (toujours en minuscules à l'écran : « sezam »). Logo : le chat-terminal sur fond menthe, avec le mot « SEZAM » (`public/marque/`, originaux dans `assets/`) ; la constante `APP_NAME` se trouve dans `lib/config.ts`.

---

## 0. Ta mission et ta façon de travailler

Tu construis **Sezam**, un réseau social **pensé d'abord pour le téléphone** où :
- les étudiants tech publient leurs projets (vidéos, images, motion design, lien GitHub) ;
- on les découvre dans un fil, et en plein écran façon TikTok ;
- on les suit, on les recommande et on leur écrit ;
- les entreprises publient leurs offres (alternance, stage, CDI) et traitent les candidatures dans un espace admin ;
- les écoles suivent leurs élèves dans leur propre espace admin.

Sezam reprend les fonctionnalités des posts de LinkedIn et la lecture immersive de TikTok, avec **une interface à lui** : noire et blanche, une seule couleur d'accent verte (celle du logo), épurée et professionnelle.

**Règle n° 1 : tout doit être visible et utilisable à chaque étape.**
- À la fin de chaque étape :
  1. lance `npm run dev` ;
  2. fais des captures avec Playwright de chaque page touchée, en **390 × 844** (téléphone, avec le tactile simulé) et en **1440 × 900** (ordinateur), enregistrées dans `captures/etape-XX/` ;
  3. regarde-les toi-même, compare-les aux sections 4 à 7 et corrige.
- Une étape n'est finie que si l'écran s'affiche avec des données, sans erreur dans la console ni dans le terminal.

**Règle n° 2 : on repart propre, sans rien supprimer.**
- Crée la branche `archive-avant-sezam` à partir de `main` et pousse-la.
- Sur `main`, déplace tout l'ancien code dans `_archive/` (`git mv`), puis crée le nouveau projet.

**Règle n° 3 : simple et lisible.** Le code et les commentaires sont en français, simples : le CTO doit pouvoir les expliquer à un jury. Pas d'abstraction inutile, et une raison notée pour chaque dépendance.

**Règle n° 4 : tu avances seul.**
- Tu enchaînes les étapes sans attendre mon accord. Tu ne t'arrêtes que s'il te manque un accès, ou après 3 échecs de suite sur la même erreur, avec une explication en 5 lignes.
- Après chaque étape, écris 2 lignes dans la conversation : ce qui est fait, et ce qu'on voit à l'écran.
- Fais un commit et un push sur `main` à chaque étape.

**Règle n° 5 : registre.** Chaque choix technique ajoute une ligne à `DECISIONS.md` (date, décision, raison).

---

## 1. Accès (déjà en place, à vérifier sans me demander)

- **GitHub** : le dépôt `maximdprt/projet_yacer2`.
- **Supabase** : le projet `kihyhsfmzwljntjnfrhh`, dans l'organisation **yacer_project**, région UE, par le serveur MCP Supabase. Si l'outil répond « permission refusée », écris-moi une seule ligne : « Accepte le serveur Supabase au redémarrage et choisis l'organisation yacer_project ».
- **Vercel** : connecté. Le projet est lié au dépôt (crée-le s'il n'existe pas).
- **Aucun service payant, aucune clé externe.**
  - Connexion par **e-mail et mot de passe** avec Supabase Auth, confirmation par e-mail désactivée pour la V1.
  - Pour les villes françaises, utilise l'API publique et gratuite du gouvernement, **geo.api.gouv.fr**, sans clé.
  - Pour les dépôts GitHub publics affichés sur un profil, utilise l'API publique de GitHub **depuis le navigateur du visiteur**, sans jeton et avec un cache de 24 h.

`.env.local` (non commité) et variables Vercel :

```
NEXT_PUBLIC_APP_NAME=sezam
NEXT_PUBLIC_SUPABASE_URL=        # avec le MCP (get_project_url)
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # avec le MCP (get_publishable_keys)
```

La clé `service_role` n'est pas utilisée dans l'app. Les données de démo sont insérées par le MCP. Ne montre jamais une clé dans la conversation et n'en commite jamais.

---

## 2. Les comptes

| Compte | Ce qu'il fait |
|---|---|
| **Membre** (étudiant ou pro) | Profil portfolio, publie, suit, recommande, écrit, postule aux offres |
| **Entreprise** | Une page entreprise et ses recruteurs (des membres rattachés à la page). Publie des offres, traite les candidatures dans l'**espace entreprise**, cherche des talents, écrit aux membres |
| **École** | Une page école et ses admins. Certifie ses élèves, valide les preuves d'alternance, suit les statistiques dans l'**espace école** |

Tout le monde voit le même fil et les mêmes profils. Les espaces admin sont en plus. À l'inscription, on choisit « Je suis étudiant ou en poste », « Je recrute pour une entreprise » ou « Je gère une école ».

**Règles fixes :**
- gratuit pour les candidats, toujours ;
- aucune IA dans l'app ;
- aucun tri de candidats par IA (le classement de la section 6 est fait de règles écrites et affichées) ;
- application déployée en France uniquement.

---

## 3. Stack

| Brique | Choix |
|---|---|
| Framework | Next.js (dernière version stable), App Router, TypeScript strict, Server Components + Server Actions. Lis la doc installée dans `node_modules/next/dist/docs/` avant d'utiliser une API Next |
| Interface | Tailwind CSS, composants shadcn/ui (restylés selon la section 4), Framer Motion (gestes et animations), Embla Carousel (carrousels d'images), icônes Lucide |
| Données | Supabase : Postgres, Auth, Realtime (messages, présence, « écrit… », notifications), Storage (médias, CV, preuves) |
| Médias | Images converties en WebP côté client avant l'envoi (2 000 px de large maximum) ; vidéos en MP4 de 60 secondes et 50 Mo maximum, avec une image de couverture générée côté client |
| App | Web app installable sur le téléphone (PWA : manifeste et icône simple avec le texte « sezam ») |
| Validation | Zod |
| Tests | Playwright (captures, parcours, gestes tactiles), Vitest (règles et classement) |
| Hébergement | Vercel (offre gratuite) |

Accès aux données : les lectures se font dans les Server Components, les écritures dans des Server Actions (`lib/actions/*.ts`), et le temps réel dans des composants client. RLS sur chaque table, dès sa création.

---

## 4. Design system

- **Couleurs** : noir `#0A0A0A`, blanc `#FFFFFF`, gris `#FAFAFA`, `#F4F4F5`, `#E4E4E7`, `#A1A1AA`, `#71717A`, `#52525B`.
- **Accent vert `#7FD1AC`** (le vert du logo ; il remplace l'orange `#FF5A1F` depuis le 2 décembre 2026 ; vert foncé `#0F5A3E` pour les petites icônes sur fond clair), déclaré une seule fois dans `--accent` pour pouvoir le changer partout plus tard. Il ne sert que pour :
  - la recommandation (icône clé verte, et bouton rempli de vert une fois cliqué) ;
  - les signaux importants : non-lus, pastilles, badge RECRUTEUR, coches « pourquoi cette offre » ;
  - la progression vers l'étoile Sezam ;
  - côté admin, les éléments nouveaux et ceux à valider.

  **Le texte sur fond vert est toujours noir**, jamais blanc, pour rester lisible.
- **Polices** : Inter (400, 500, 600) pour le texte ; JetBrains Mono pour les éléments tech (liens GitHub, heures dans la messagerie, pseudo `@`).
- **Formes** : cartes à coins de 14 à 16 px, bordure `1px #E4E4E7`, aucune ombre (sauf les panneaux flottants). Boutons principaux noirs et pleins ; boutons secondaires avec une bordure.
- **Contrôles centrés** : les onglets sont des capsules centrées (fond `#F4F4F5`, onglet actif noir avec texte blanc), et les filtres sont des boutons centrés sous les onglets (« Tous les secteurs ▾ », « Toute la France ▾ »). Pas de rangée de pastilles qui défile.
- **Touchés** : zones de 44 px minimum. Contraste AA. Focus visible. Le clavier fonctionne partout. Les animations sont coupées si `prefers-reduced-motion` est activé.
- **Le nom** : le logo (chat-terminal) suivi du mot « SEZAM » en version sticker claire (`NomSezam`).

---

## 5. Écrans sur téléphone (390 px)

### 5.1 Barre de navigation du bas (fixe, 72 px)
Cinq onglets, de gauche à droite : **Explorer** (boussole), **Opportunités** (mallette), **Accueil** (maison, au centre), **Messages** (bulle, avec une pastille verte du nombre de non-lus), **Profil** (mon avatar).
- L'onglet actif a son icône dans une capsule noire de 44 × 30 px, avec le libellé en gras.
- Pas de bouton « + » dans cette barre.

### 5.2 Accueil (le fil)
- **En-tête** : « sezam » à gauche ; à droite, la cloche (avec un point vert s'il y a du nouveau) et le bouton noir **« Créer »**.
- **Onglets centrés** : **Découvrir** | **Abonnements**.
- **Filtres centrés** : « Tous les secteurs ▾ » et « Toute la France ▾ ». Chacun ouvre un panneau qui monte du bas de l'écran : la liste des secteurs à cocher, et une ville avec un rayon (10, 30, 50, 100 km, ou toute la France).
- **Post**, structuré comme sur LinkedIn :
  1. avatar, nom, ✓ s'il s'agit d'un élève vérifié, puis « Étudiant · École · Ville · 3 h », et le bouton « S'abonner » à droite ;
  2. le texte coupé à 3 lignes, avec « …voir plus » ;
  3. **un grand média** (coins de 14 px, environ 300 px de haut) :
     - une vidéo qui démarre sans le son quand elle est visible à plus de 60 %, et se met en pause sinon ;
     - ou un carrousel d'images avec l'indicateur « 1/5 » ;
     - ou un GIF ou un motion design.

     Un bouton ⤢ en haut à droite **ouvre la vue plein écran** (section 5.3). Toucher le média l'ouvre aussi.
  4. le secteur (pastille avec un point vert) et le lien GitHub façon terminal (`owner/repo`, en monospace) ;
  5. les compteurs : « 248 j'aime · 31 commentaires · 57 recommandations » ;
  6. la barre d'actions : **J'aime**, **Commenter**, **Recommander** (icône clé verte), **Partager**.
- On fait défiler le fil verticalement, 10 posts à la fois, et la suite se charge en approchant de la fin.
- **Découvrir** affiche les posts récents, filtrés selon les choix ; **Abonnements** n'affiche que les comptes suivis. L'ordre est chronologique dans les deux cas.

### 5.3 Vue plein écran façon TikTok (la lecture immersive)
Elle s'ouvre quand on touche un média ou le bouton ⤢, depuis le fil, un profil ou Explorer. Son adresse est `/regarder/[postId]?depuis=fil|profil|explorer&secteur=…`, pour que le bouton retour et le partage fonctionnent.
- **Écran entier, fond noir**, le média occupant toute la hauteur (vidéo en `object-fit: cover` si elle est verticale, `contain` sinon).
- **Balayer vers le haut ou le bas** passe au post suivant ou précédent, avec un geste qui accroche chaque post (Framer Motion, `drag="y"`, seuil de 20 % de la hauteur ou geste rapide).
  - L'ordre suit le contexte d'ouverture : le même fil, avec les mêmes filtres, ou les projets du même profil.
  - Ne garde que 3 posts montés dans la page (précédent, actuel, suivant) et précharge la vidéo suivante.
- **Balayer à gauche ou à droite** fait défiler les images d'un carrousel, avec des points en haut de l'écran.
- **Vidéo** :
  - lecture automatique et en boucle ; un toucher met en pause ou relance ;
  - un bouton son ;
  - une barre de progression fine en bas, qu'on peut faire glisser ;
  - **un double toucher = J'aime**, avec une animation de cœur.
- **Colonne d'actions à droite** :
  - l'avatar, qui ouvre le profil, avec en dessous un petit bouton « S'abonner » si on ne suit pas encore la personne ;
  - J'aime et son compteur ;
  - Commenter et son compteur : ouvre les commentaires dans un panneau qui monte du bas, sur 70 % de l'écran, avec la vidéo qui continue au-dessus ;
  - **Recommander** (clé verte) et son compteur ;
  - Partager.
- **En bas à gauche** :
  - `@pseudo`, avec le badge « Élève vérifié » s'il y a lieu ;
  - le texte du post sur 2 lignes, qui s'ouvre au toucher ;
  - le secteur ;
  - la pastille GitHub `owner/repo`, qui ouvre le dépôt.
- **En haut** : une croix pour fermer, et le nom du contexte (« Découvrir · Jeux vidéo », « Projets de Léa »). **Balayer vers le bas** depuis le haut de l'écran ferme aussi la vue, et ramène au même endroit du fil.
- **Ordinateur** : la vue s'ouvre dans une fenêtre au centre (le média en 9:16 ou dans son format d'origine, les actions à droite). Les flèches haut et bas du clavier changent de post, Échap ferme, la molette change de post.
- **Accessibilité** : tous les boutons ont un libellé ; une option « Lecture automatique » dans les réglages ; aucune lecture automatique si `prefers-reduced-motion` est activé.

### 5.4 Créer un post
- **En-tête** : « Annuler », « Nouveau post », puis le bouton noir « Publier ».
- **Auteur et visibilité** : « Visible par tout le monde », ou « Abonnés seulement ».
- **Texte** : obligatoire, 3 000 caractères maximum.
- **Médias** : jusqu'à 10 images, ou 1 vidéo de 60 s maximum, ou un GIF. On peut les réordonner en les faisant glisser, et retirer chacun d'eux avec une croix.
- **Bloc de champs** :
  - lien GitHub (facultatif ; on vérifie seulement le format `https://github.com/owner/repo`) ;
  - **secteur** (liste, facultatif) ;
  - hashtags.
- **Une phrase d'aide** : « Le secteur fait apparaître ton post dans le bon fil, et aide les recruteurs du secteur à trouver ton profil. »

### 5.5 Explorer
- **En-tête** : le titre et une grande recherche : « Une personne, un projet, une entreprise ».
- **Onglets centrés** : Talents | Projets | Entreprises | Écoles.
- **Secteurs** : une grille de 8 tuiles (Jeux vidéo, Cybersécurité, Web, Data et IA, 3D et Motion, Réseaux, Mobile, Robotique). Toucher une tuile ouvre la liste filtrée, puis la vue plein écran.
- **Talents près de toi** : des cartes qui défilent de gauche à droite (avatar, nom, titre, nombre de recommandations, distance), et un bouton pour régler la ville et le rayon.
- **Entreprises qui recrutent en ce moment** : la liste des entreprises avec leur nombre d'offres et leurs villes.

### 5.6 Opportunités
- **Onglets centrés** : **Faites pour moi** | **Toutes** | **Candidatures**.
- **Filtres centrés** : type (alternance, stage, CDI), secteur, ville et rayon.
- **Une phrase d'explication** : « Classées selon ton secteur, ta ville, le type de contrat et ta disponibilité. *Comment ça marche* ».
- **Carte d'offre** :
  - logo et nom de l'entreprise, commune, mode (sur site, hybride ou télétravail), distance, date de publication ;
  - le titre, puis la durée, la date de début et le niveau ;
  - **« pourquoi pour toi »** : des pastilles avec une coche verte (« Cybersécurité », « 12 km », « Alternance », « Dispo janvier ») ;
  - le nombre de candidatures, et le bouton **Postuler** (noir) ou « Candidature envoyée ».
- **Postuler** ouvre un panneau du bas avec un récapitulatif de ce qui sera envoyé (le profil Sezam, avec le CV, le GitHub et les projets), un message facultatif de 500 caractères maximum, et le bouton « Envoyer ma candidature ».
- **Candidatures** : la liste des candidatures avec leur statut (Envoyée, Vue, En discussion, Entretien, Retenue, Non retenue), mis à jour en temps réel.
- **Offres enregistrées** : avec l'icône marque-page.

### 5.7 Messages (style pro et tech)
- **Liste** :
  - recherche, puis onglets centrés : Tout | Recruteurs (avec une pastille verte) | Non lus ;
  - chaque ligne a un avatar (carré pour une entreprise, rond pour une personne), un point noir quand la personne est en ligne, le nom, le badge vert **RECRUTEUR** s'il y a lieu, l'heure en monospace, un aperçu sur une ligne et un point vert quand c'est non lu.
- **Conversation** :
  - en-tête avec un bouton retour, l'avatar, le nom, puis « Recruteur · Entreprise · en ligne » ;
  - bulles : celles des autres avec une bordure grise, les miennes noires avec du texte blanc ;
  - heures et « vu · 14:06 » en monospace ;
  - indicateur « écrit… » ;
  - cartes partagées : une offre, un projet, un profil ;
  - zone de saisie avec « + » (joindre un projet ou une offre), le champ, et le bouton d'envoi rond et noir.
- **Tout le monde peut écrire à tout le monde.** Bloquer et Signaler sont dans le menu « … ».

### 5.8 Profil

**Mon profil (onglet en bas à droite)** :
- en-tête avec `@pseudo` en monospace et le menu des réglages ;
- avatar de 84 px, nom, puis **une phrase d'accroche** ;
- la ligne « titre · école · **Élève vérifié** » ;
- la ligne « Ville (département) · mobile 50 km · cherche une alternance, sept. 2027 » ;
- compteurs : abonnés, abonnements, **recommandations** (avec la clé verte) ;
- **la barre de progression verte vers 1 000 recommandations**, avec « Étoile Sezam à 1 000 recommandations ». À 1 000, une **étoile** apparaît à côté du nom, partout dans l'app ;
- les boutons « Modifier le profil » (noir) et « Partager le profil » ;
- les liens GitHub (`pseudo`, en monospace), CV et Portfolio ;
- **onglets** :
  - **Projets** : une grille de 2 colonnes (média, titre, secteur, nombre de recommandations) ; toucher un projet ouvre la vue plein écran ;
  - **GitHub** : les dépôts publics (nom, description, langage, étoiles), récupérés depuis l'API publique de GitHub ;
  - **Expériences** : logo, poste, entreprise, ville, durée, technologies ;
  - **Recos** : les recommandations reçues, avec leur message, et le nombre de recommandations par secteur.

**Profil d'un autre membre** : les mêmes éléments, avec les boutons **S'abonner**, **Recommander** (avec une fenêtre pour ajouter un mot facultatif de 280 caractères maximum) et **Message**, une cloche pour être prévenu de ses nouveaux posts, et un menu « … » (Partager, Bloquer, Signaler).

**Modifier le profil** :
- photo, nom, pseudo, accroche, titre ;
- école ;
- **commune** (autocomplétion avec geo.api.gouv.fr, qui enregistre le code INSEE, le code postal, le département, la région et les coordonnées) ;
- **mobilité** : rayon en km, régions acceptées, télétravail accepté ;
- ce que je recherche : alternance, stage ou CDI, rythme, date de disponibilité ;
- **secteurs** (3 maximum) et compétences ;
- GitHub, portfolio, **CV** (un PDF de 5 Mo maximum, ou un lien) ;
- expériences ;
- confidentialité : profil visible des recruteurs (oui ou non), statut en ligne affiché (oui ou non).

### 5.9 Notifications
Elles s'ouvrent par la cloche, sur une page avec des onglets centrés : Tout | Recommandations | Candidatures.
- **Événements notifiés** : J'aime, commentaire, réponse, nouvel abonné, recommandation, message, changement de statut d'une candidature, nouveau post d'un compte dont on a activé la cloche, élève vérifié par l'école, alternance validée.
- Tout s'affiche en temps réel, avec la pastille verte.

---

## 6. Le classement des offres et des candidats (règles fixes, sans IA)

Il sert à trois endroits : l'onglet **« Faites pour moi »** des étudiants, l'ordre **« les plus adaptées »** des candidatures côté entreprise, et la **recherche de talents** des recruteurs.

**Données utilisées** : uniquement des critères professionnels.
- Côté membre : secteurs, commune et coordonnées, mobilité (rayon, régions, télétravail), type de contrat recherché, date de disponibilité, recommandations reçues **dans le secteur**, activité récente, profil complet ou non.
- Côté offre : secteur, commune et coordonnées, mode (sur site, hybride ou télétravail), type de contrat, date de début.
- **Jamais** : âge, genre, photo, nationalité, adresse exacte, ni aucune donnée sensible.

**Filtres éliminatoires** :
- le type de contrat ne correspond pas ;
- la distance dépasse la mobilité du membre, sauf si l'offre est en télétravail ou si sa région fait partie des régions acceptées.

**Points**, de 0 à 100 au total. Les poids sont stockés dans la table `reglages_classement` et affichés sur `/comment-ca-marche` :

| Critère | Points |
|---|---|
| Secteur identique | 30 (10 si le secteur est voisin) |
| Distance : à l'intérieur du rayon de mobilité | 20, puis dégressif jusqu'à 0 à la limite du rayon |
| Disponibilité compatible avec la date de début | 15 |
| Recommandations dans le secteur | 20, selon `min(1, log10(1 + n) / 3)` (le plafond de 20 points est atteint vers 1 000 recommandations) |
| Activité récente (post, commentaire ou connexion de moins de 30 jours) | 10 |
| Profil complet (CV, GitHub, au moins 1 projet) | 5 |

**Ce qui est affiché** : chaque résultat montre ses raisons sous forme de pastilles (« Cybersécurité », « 12 km », « Alternance », « Dispo janvier », « 41 recos en Web »). Le score chiffré, lui, n'est jamais affiché à l'étudiant.

**Le recruteur décide toujours seul** : le classement l'aide, il ne refuse et ne sélectionne personne automatiquement.

**Implémentation** :
- une fonction SQL `classer_offres(membre_id, filtres)` et une fonction SQL `classer_candidats(offre_id)` ;
- la même règle en TypeScript pur (`lib/regles/classement.ts`) ;
- des tests Vitest qui vérifient que les deux donnent le même ordre ;
- la distance est calculée avec la formule de haversine à partir des coordonnées.

**Recommandations et anti-abus** :
- une recommandation par personne et par profil ; on ne peut pas se recommander soi-même ;
- elle compte dans le secteur du post depuis lequel elle est faite, ou dans le secteur principal du profil ;
- elle ne compte que si l'auteur a un compte actif (profil complété et au moins 7 jours d'ancienneté, ou au moins un post) ;
- 20 recommandations par jour maximum par auteur ;
- on peut retirer une recommandation qu'on a donnée.

---

## 7. Espaces admin (ordinateur, 1280 px et plus)

Mise en page : barre du haut (« sezam | Espace entreprise » et l'identité du compte à droite), menu à gauche de 220 px, contenu fluide.

### 7.1 Espace entreprise (`/entreprise`)
- **Menu** : Mes offres, **Candidatures**, Chercher des talents, Page entreprise, Messages, et le bouton « Publier une offre ».
- **Mes offres** : créer, modifier, mettre en pause ou clôturer une offre. Une offre comprend :
  - le titre, le type (alternance, stage ou CDI), le secteur ;
  - la commune (geo.api.gouv.fr) et le mode (sur site, hybride ou télétravail) ;
  - la durée, la date de début, le niveau, la description et les technologies.
- **Candidatures** :
  - un sélecteur d'offre ;
  - 4 chiffres : Nouvelles, Contactées, Entretiens, Retenues (ce dernier en vert sur fond noir) ;
  - un tableau trié par « **les plus adaptées** » (section 6), avec la mention « Ordre calculé avec des règles publiques. C'est vous qui décidez. ». Chaque ligne contient :
    - le candidat (avatar, nom, école, ville) ;
    - « Pourquoi en tête » (les pastilles) ;
    - les recommandations (avec la clé verte) ;
    - le statut (Nouvelle avec une bordure verte, Contactée, Entretien, Retenue, Non retenue) ;
    - les actions Profil et Message.
  - **Un panneau à droite pour le candidat sélectionné** : accroche, recommandations, projets, distance, GitHub, CV, le message joint, puis les boutons « Proposer un entretien » (qui crée un message et passe le statut à Entretien) et « Refuser ».
  - Le candidat est prévenu de chaque changement de statut.
- **Chercher des talents** : des filtres (secteur, ville et rayon, type, disponibilité) et des résultats classés avec leurs raisons. Seuls les membres qui ont accepté d'être visibles des recruteurs apparaissent.
- **Page entreprise** : nom, logo, description, site, secteurs, villes. C'est la page publique `/e/[slug]` (ses offres et ses posts).
- **Recruteurs** : un admin de l'entreprise invite d'autres recruteurs par leur e-mail.

### 7.2 Espace école (`/ecole`)
- **Menu** : Tableau de bord, Élèves, **À valider** (avec une pastille verte), Inviter des élèves, Page de l'école.
- **Tableau de bord** : le nom de la promo, un filtre par formation, un bouton « Exporter » (CSV), et 5 chiffres :
  - élèves vérifiés sur le nombre d'inscrits ;
  - recommandations reçues, avec la progression du mois ;
  - **messages de recruteurs** reçus par les élèves (le nombre seulement, jamais le contenu) ;
  - candidatures envoyées et entretiens ;
  - **alternances trouvées** et taux de placement (sur fond noir, chiffre en vert).
- **Tableau des élèves** : filtres Tous, En recherche, Alternance trouvée, À accompagner. Chaque ligne affiche l'élève (secteur, ville), ses recommandations, ses messages de recruteurs, ses candidatures et son statut (Alternance avec preuve validée, Alternance sans preuve, Entretien en cours, En recherche, À accompagner).
- **À valider** :
  - **Preuves d'alternance** : l'élève déclare son alternance (entreprise, date, PDF facultatif), et l'école clique sur « Valider » ou « Refuser ». Une alternance déclarée sans preuve s'affiche comme « non vérifiée ».
  - **Certification d'inscription** : un élève qui dit appartenir à l'école apparaît ici, et l'école clique sur « Certifier l'élève » (le badge « Élève vérifié » apparaît sur son profil) ou « Ce n'est pas un élève ».
- **À accompagner** : les élèves qui n'ont reçu aucun message de recruteur depuis 30 jours.
- **Inviter des élèves** : un lien avec un code (`/rejoindre/[code]`). Un élève inscrit par ce lien est rattaché à l'école et certifié automatiquement.

---

## 8. Version ordinateur pour les membres (1440 px)

C'est la même app, dans une mise en page propre à 3 colonnes :
- **À gauche (240 px)** : le nom « sezam », puis la navigation verticale (Accueil, Explorer, Opportunités, Messages, Notifications, Profil), et le bouton noir « Créer un post ».
- **Au centre (600 px maximum)** : le fil, avec les mêmes onglets et filtres centrés.
- **À droite (320 px)** : une carte de mon profil (recommandations et barre de progression verte, recruteurs intéressés, vues du profil), « Entreprises qui recrutent » et « À découvrir ».

Les messages s'ouvrent dans une page en deux volets (la liste et la conversation). La vue plein écran devient une fenêtre au centre (section 5.3).

---

## 9. Données (Supabase)

Noms en français sans accents, clés en `uuid`, `created_at timestamptz default now()`.

```
profils            id = auth.users.id, type (membre | entreprise_admin | ecole_admin), pseudo unique, prenom, nom,
                   accroche, titre, avatar_url, ecole_id, eleve_verifie bool, entreprise_id (recruteur),
                   commune_insee, commune_nom, code_postal, departement, region, lat, lng,
                   mobilite_km int, regions_acceptees text[], teletravail_ok bool,
                   recherche_contrats text[], rythme, disponibilite date, secteurs text[], competences text[],
                   github_pseudo, portfolio_url, cv_url, cv_chemin, visible_recruteurs bool default true,
                   afficher_en_ligne bool default true, vu_en_ligne_at, etoile bool default false, demo bool
secteurs           code, nom, voisins text[]                       (les 8 secteurs et leurs secteurs voisins)
experiences        id, profil_id, poste, entreprise, ville, debut, fin, technologies text[], description
posts              id, auteur_id, texte, github_url, secteur, hashtags text[], visibilite (public | abonnes), demo bool
medias             id, post_id, type (image | video | gif), chemin, couverture_chemin, largeur, hauteur, duree_s, ordre
jaime              post_id, profil_id
commentaires       id, post_id, auteur_id, parent_id, contenu
recommandations    id, auteur_id, cible_id, post_id null, secteur, message, compte bool, created_at
                   (unicité de auteur_id + cible_id ; un trigger calcule « compte » selon les règles d'activité)
abonnements        suiveur_id, suivi_id, cloche bool default false
entreprises        id, slug, nom, logo_url, description, site, secteurs text[], villes text[]
ecoles             id, slug, nom, ville, logo_url, code_invitation
ecole_admins       ecole_id, profil_id
offres             id, entreprise_id, auteur_id, titre, type (alternance | stage | cdi), secteur, commune_insee,
                   commune_nom, lat, lng, mode (site | hybride | teletravail), duree_mois, debut date, niveau,
                   description, technologies text[], statut (ouverte | pause | close)
candidatures       id, offre_id, membre_id, message, statut (envoyee | vue | discussion | entretien | retenue | non_retenue),
                   created_at, maj_at                                (unicité de offre_id + membre_id)
offres_enregistrees membre_id, offre_id
alternances        id, eleve_id, ecole_id, entreprise, debut, preuve_chemin, statut (a_valider | validee | refusee | sans_preuve)
demandes_ecole     id, eleve_id, ecole_id, statut (a_valider | certifie | refuse)
conversations      id, dernier_message_at
participants       conversation_id, profil_id, dernier_lu_at, bloque bool
messages           id, conversation_id, auteur_id, contenu, type (texte | offre | post | profil), ref_id, supprime bool
notifications      id, profil_id, type, acteur_id, ref_id, lu bool
signalements       id, auteur_id, cible_type, cible_id, raison
reglages_classement cle, valeur                                     (les poids de la section 6)
```

**Fonctions et vues** :
- le fil : `fil(onglet, secteurs, commune_insee, rayon_km, limite, curseur)` ;
- la vue plein écran : `suite_regarder(contexte, post_id, sens)`, qui donne le post suivant et le précédent dans le même contexte ;
- le classement : `classer_offres`, `classer_candidats`, `chercher_talents` ;
- les espaces admin : `stats_ecole`, `eleves_ecole(filtre)`, `stats_offre` ;
- la messagerie : la vue `conversations_liste`, et `ouvrir_conversation(autre_id)` ;
- l'étoile : `etoile` passe à `true` à 1 000 recommandations qui comptent.

**Triggers** :
- profil créé à l'inscription ;
- notifications ;
- compteur de recommandations et étoile ;
- statut d'une candidature passé à « vue » quand l'entreprise ouvre le profil ;
- élève rattaché et certifié automatiquement par le lien d'invitation.

**RLS sur chaque table** :
- le contenu public est lisible par tous, l'écriture est réservée au propriétaire ;
- les messages ne sont lisibles que par les participants ;
- une candidature n'est visible que par le candidat et les recruteurs de l'entreprise de l'offre ;
- les données d'élèves visibles dans l'espace école se limitent aux élèves de l'école, avec des **nombres** de messages et de candidatures, jamais leur contenu ;
- une preuve d'alternance n'est visible que par l'élève et les admins de son école.

**Storage** :
- `medias` est public en lecture, et chacun n'écrit que dans son propre dossier ;
- `cv` est privé : on le lit avec une URL signée, pour les membres connectés et pour les recruteurs à qui le membre a envoyé une candidature ;
- `preuves` est privé.

**Realtime** : `messages`, `participants`, `notifications`, `candidatures`.

Après chaque migration, lance `get_advisors` (sécurité) et corrige chaque alerte.

---

## 10. Données de démo

`supabase/seed.sql`, tout marqué `demo = true` :
- **Médias** : génère-les toi-même, sans rien télécharger et sans problème de droits :
  - **12 courtes vidéos MP4 verticales** de 8 à 15 s, avec ffmpeg (motifs animés, faux écrans de jeu en pixel art, défilement de code, rendu 3D simple), et leur image de couverture ;
  - **30 images** (captures d'interface, schémas, plans d'ensemble), avec sharp ou canvas.
- **Écoles** : Eugenia School (Paris, Lyon), Epitech Lyon, HETIC (Paris), INSA Lyon.
- **Entreprises** : Ubisoft (Montpellier, Lyon), Thales (Paris, Toulouse), Sopra Steria (Villeurbanne), Doctolib (Paris), Capgemini (Lyon), avec **12 offres** réalistes et localisées.
- **Membres** : 30 étudiants et 8 pros, avec de vraies communes françaises et leurs coordonnées, des secteurs variés, et entre 10 et 1 200 recommandations (au moins 1 profil au-dessus de 1 000, pour montrer l'étoile).
- **Posts et interactions** : 60 posts répartis sur 3 semaines, 400 J'aime, 150 commentaires, 300 abonnements, 25 candidatures avec des statuts variés.
- **Messagerie** : 12 conversations réalistes, dont 3 avec des recruteurs.
- **Côté école** : 5 alternances à valider, 4 validées, 2 demandes de certification.
- **Comptes de connexion** (mot de passe `Demo2026!`, à écrire dans le README) :
  - `etudiant@demo.fr` (Léa Martin, Lyon) ;
  - `recruteur@demo.fr` (Karim Brahimi, Ubisoft) ;
  - `ecole@demo.fr` (admin Eugenia School).

---

## 11. Règles légales (France)

- **Gratuit pour les candidats** (article L5321-3 du Code du travail) : pas de boost payant, et aucune prime versée aux personnes qui recommandent.
- **RGPD** :
  - données hébergées dans l'UE ;
  - consentements horodatés à l'inscription ;
  - « visible des recruteurs » désactivable à tout moment ;
  - le CV n'est transmis qu'aux recruteurs des offres où le membre a postulé ;
  - export des données en JSON et suppression du compte (en cascade, médias compris) dans les réglages ;
  - aucun cookie publicitaire, seulement les cookies de session ;
  - une page `/confidentialite` qui liste les sous-traitants : Supabase, Vercel, GitHub (lecture publique), et geo.api.gouv.fr.
- **AI Act** : aucune IA dans l'app. Le classement de la section 6 est fait de règles fixes, publiées sur `/comment-ca-marche`, et c'est le recruteur qui décide.
- **Non-discrimination** (articles L1132-1 et L1221-6 à 9 du Code du travail) : seuls des critères professionnels sont utilisés, et les candidats sont informés de la méthode (`/comment-ca-marche`).
- **Modération (DSA)** : un bouton Signaler sur les posts, les commentaires, les profils, les messages et les offres, et une page `/regles`.

---

## 12. Plan de construction

À chaque étape : le code, la migration, les captures (390 et 1440 px), les corrections, puis un commit et un push sur `main`.

| Étape | Contenu | Ce qu'on doit voir |
|---|---|---|
| 0 | Branche d'archive, ancien code dans `_archive/`, nouveau Next.js + Tailwind + shadcn + Framer Motion, design system (section 4), Supabase par le MCP, Vercel, **premier déploiement** | L'URL Vercel affiche l'écran de connexion de Sezam, en noir et blanc |
| 1 | Auth, choix du type de compte, tables `profils`, `ecoles`, `entreprises` + RLS, comptes de démo | Je me connecte avec les 3 comptes |
| 2 | Coquille de l'app : barre du bas à 5 onglets, en-tête de l'Accueil, version ordinateur à 3 colonnes | Navigation complète entre les 5 onglets, en téléphone et en ordinateur |
| 3 | Posts, médias (envoi, compression, couverture), création d'un post, fil (Découvrir, Abonnements, filtres centrés), médias et posts de démo | Le fil défile avec des vidéos et des carrousels ; je publie un post avec une vidéo |
| 4 | **Vue plein écran façon TikTok** (section 5.3) : balayages vertical et horizontal, lecture automatique, double toucher, colonne d'actions, commentaires dans un panneau du bas, fermeture par balayage, adresse `/regarder/…`, version ordinateur avec le clavier | Test Playwright en tactile simulé : balayer vers le haut passe au post suivant, balayer à droite fait défiler les images, le double toucher ajoute un J'aime, balayer vers le bas ferme la vue et revient au même endroit du fil |
| 5 | J'aime, commentaires et réponses, partage, abonnements et cloche | Les compteurs bougent partout, dans le fil comme dans la vue plein écran |
| 6 | Profil complet (section 5.8), modification, commune avec geo.api.gouv.fr, onglets Projets, GitHub, Expériences et Recos | Le profil de Léa ressemble au prototype ; ses dépôts GitHub s'affichent |
| 7 | Recommandations : règles d'activité, secteur, compteur, barre de progression verte, étoile à 1 000, anti-abus | Je recommande Léa depuis un post ; le compteur et la barre bougent ; le profil à plus de 1 000 affiche l'étoile |
| 8 | Messagerie temps réel (section 5.7) : présence, « écrit… », « vu », cartes partagées, blocage | Deux navigateurs discutent en direct ; le badge RECRUTEUR s'affiche |
| 9 | Notifications en temps réel | Une recommandation fait apparaître la pastille sans recharger la page |
| 10 | Explorer (recherche, secteurs, talents proches, entreprises) | Les tuiles de secteur ouvrent la liste filtrée, puis la vue plein écran |
| 11 | Offres, Opportunités (Faites pour moi, Toutes, Candidatures), Postuler, **classement de la section 6** en SQL et en TypeScript, avec ses tests | « Faites pour moi » affiche les raisons de chaque offre ; les tests SQL et TS donnent le même ordre |
| 12 | Espace entreprise : offres, candidatures triées par « les plus adaptées », panneau du candidat, statuts prévenus au candidat, recherche de talents, page entreprise, invitation de recruteurs | Karim fait passer une candidature à « Entretien », et Léa le voit dans Candidatures |
| 13 | Espace école : tableau de bord, élèves, preuves, certifications, à accompagner, lien d'invitation, export CSV | L'école valide une alternance, et le statut change partout |
| 14 | Pages légales, réglages (export, suppression, confidentialité), signalements, PWA, finitions (animations, états vides, squelettes de chargement, accessibilité) | Captures propres sur toutes les pages, aucune erreur dans la console, Lighthouse ≥ 90 en accessibilité sur mobile |
| 15 | **Mise en production** sur Vercel, vérification de chaque écran en production avec les 3 comptes de démo, README final | Je reçois l'URL et les 3 comptes, et tout marche sur mon téléphone |

---

## 13. Hors V1 (à ne pas construire)

- IA de toute sorte.
- Paiement et abonnements payants.
- Stories et lives.
- Appels audio ou vidéo.
- Groupes et événements.
- Connexion avec Google ou GitHub.
- Application native sur les stores (la V1 est une PWA).
- Traductions (français uniquement).
- Mode sombre, sauf la vue plein écran, qui est noire par nature.

---

## 14. Définition de « terminé »

- L'URL Vercel de production fonctionne sur téléphone et sur ordinateur, avec les 3 comptes de démo.
- Le fil, la **vue plein écran façon TikTok** (balayages, lecture automatique, actions, commentaires), les posts, les profils, les recommandations et l'étoile, la messagerie, les notifications, Explorer, les Opportunités et leur classement, l'espace entreprise et l'espace école fonctionnent avec des données de démo réalistes.
- Les captures de `captures/etape-15/` correspondent aux sections 4 à 8.
- Aucune erreur dans la console. RLS sur toutes les tables, et `get_advisors` sans alerte de sécurité. Aucune clé dans le dépôt.
- Le README contient l'URL, les comptes de démo, l'installation en 4 commandes, l'architecture en 10 lignes et le fonctionnement du classement.

---

## Pour commencer

Réponds en 5 lignes au maximum :
1. ce que tu as compris ;
2. le résultat de ta vérification des accès GitHub, Supabase (`kihyhsfmzwljntjnfrhh`) et Vercel.

Puis lance l'étape 0 et enchaîne jusqu'à l'étape 15.
