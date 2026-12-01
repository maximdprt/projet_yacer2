# Interface : équivalence écran par écran avec LinkedIn

> Référence de l'agent `auditeur` (section 6 du cadrage). **Règle d'or : un utilisateur de LinkedIn trouve chaque
> chose au même endroit sans réfléchir.** Pour chaque écran : l'élément LinkedIn, notre équivalent, le fichier.
> Identité : plus tech (carte GitHub façon terminal, police JetBrains Mono, tags monospace colorés), plus chaleureuse
> (anneaux d'avatar, coins à 16 px, micro-animations Framer Motion, emoji, toasts, états vides encourageants), très
> pro (fonds blancs, une couleur d'accent par élément, pas de stories, pas de défilement infini).

Légende des statuts (anneau d'avatar, `components/avatar.tsx`) : **violet** = en recherche, **vert d'eau** = en
alternance, **ambre** = pro. Présence : point vert plein = en ligne ; anneau vert = actif il y a moins de 15 min.

## 1. Barre du haut (toutes les pages connectées)

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Barre fixe blanche, ~52 px | Identique, `sticky top-0`, bordure basse fine | `components/layout/barre-haut.tsx` |
| Logo « in » à gauche | Logo « [Nom] » (`APP_NAME`) en pastille violette, police mono | idem |
| Champ « Recherche » arrondi à gauche | Identique → `/recherche?q=` | idem, `app/(app)/recherche/page.tsx` |
| Accueil | Accueil → `/fil` | `components/layout/lien-nav.tsx` |
| Réseau | Réseau → `/reseau` | idem |
| Emplois | **Talents** → `/talents` (seulement si en poste) | idem |
| Messagerie (pastille rouge) | Messagerie → `/messagerie`, pastille = conversations non lues (`nb_conversations_non_lues`) | idem |
| Notifications (pastille rouge) | Notifications → `/notifications`, pastille temps réel | `components/notifications/cloche.tsx` |
| Vous ▾ (avatar, menu) | Vous ▾ : carte nom/titre, « Voir mon profil », Demandes, Réglages et confidentialité, Se déconnecter | `components/layout/barre-haut.tsx` |
| Pour les entreprises | **Écoles** → `/ecole` (administrateurs d'école seulement), à droite après un séparateur | idem |
| Onglet actif souligné | Trait noir sous l'onglet actif, `aria-current="page"` | `components/layout/lien-nav.tsx` |

## 2. Accueil (fil) — `/fil`

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| 3 colonnes (225 / 555 / 300 px) | Identique ; une colonne sur mobile | `app/(app)/fil/page.tsx` |
| Gauche : carte profil (bannière, avatar, nom, titre) | Identique, avatar avec anneau de statut | `app/(app)/fil/page.tsx` |
| « Vues du profil » | « Vues du profil » (compteur par jour, sans identité des visiteurs, `vues_profil`) | idem |
| « Impressions des posts » | **« Recommandations reçues »** (nombre de recommandations affichées) | idem |
| Raccourcis (Éléments enregistrés, Groupes…) | « Mes projets », « Demandes », « Enregistrés » | idem |
| Centre : « Commencer un post » (avatar + champ arrondi) | Identique ; ouvre une fenêtre modale façon LinkedIn | `components/post/` (composeur) |
| Boutons du composeur (Média, Événement, Article) | **« Lien GitHub », « Démo », « Stack », « Onglet »** | idem |
| Séparateur « Trier par : Pertinence » | « Trier par : Récents » (seul ordre possible, chronologique) | `app/(app)/fil/page.tsx` |
| Posts | Cartes de post (§3), apparition douce Framer Motion | `components/post/carte-post.tsx` |
| Défilement infini | **Bouton « Voir plus »** (pagination de 10, choix « très pro ») | `app/(app)/fil/page.tsx` |
| Droite : « LinkedIn Actualités » | **« Juniors recommandés cette semaine »** (règle fixe affichée) | idem |
| Droite : « Ajouter à votre fil » | « Ajouter à votre fil » (`suggestions_reseau`, « + Suivre ») | idem |
| Pied de page (liens légaux) | Comment ça marche, Règles, Confidentialité, Mentions légales | `components/layout/pied-de-page.tsx` |

## 3. Carte de post

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| « X a republié » au-dessus | « Karim a republié » (+ son commentaire éventuel) | `components/post/carte-post.tsx` |
| Avatar, nom, badge, titre, date relative | Identique ; badge « Pro · poste, entreprise » (ambre) ou statut | idem, `components/badges-membre.tsx` |
| « + Suivre » | « + Suivre » | `components/bouton-suivre.tsx` |
| Menu « … » (Enregistrer, Copier le lien, Signaler) | Identique | `components/post/`, `components/signaler.tsx` |
| Texte avec « … voir plus » | Identique | `components/post/` |
| Aperçu de lien / média | **Carte GitHub façon terminal** (fond sombre, JetBrains Mono, `owner/repo`, image `opengraph.githubassets.com` chargée par le navigateur, carte sans image si elle ne charge pas) | `components/post/carte-github.tsx` |
| Hashtags | Tags de stack en police mono, chacun sa couleur ; badge « Construit avec l'IA » / « Sans IA » (neutre) | `components/post/` |
| Ligne de compteurs « 12 · 4 commentaires · 2 republications » | Identique | `components/post/carte-post.tsx` |
| J'aime · Commenter · Republier · Envoyer | Identique (petit rebond sur J'aime) | idem |
| — | **Recommander** (corail), si l'utilisateur est un pro vérifié autorisé | idem |
| Commentaires sous le post, réponses sur un niveau | Identique (une réponse de 3e niveau est refusée par la base) | `components/post/` |

## 4. Profil — `/in/[pseudo]` (même URL que LinkedIn)

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Bannière | Bannière de couleur (violet, corail, vert, ambre, rose) | `components/profil/` |
| Photo ronde qui chevauche la bannière | Avatar rond qui chevauche la bannière, **anneau de couleur selon le statut** | idem |
| Nom, titre, ville, école, « 500+ relations » | Nom, titre, ville, école, **nombre d'abonnés** | idem |
| Boutons « Message », « Suivre », « Plus » | « Message », « Suivre », **« Recommander »**, « Plus » (Signaler, Copier le lien) | idem, `components/messagerie/bouton-message.tsx` |
| Liens (site web) | Boutons CV (membres connectés seulement), GitHub, LinkedIn, portfolio | idem |
| Encadré « Ouvert au travail » | Encadré « Ouvert à » (alternance, stage ou CDI + domaines) | idem |
| Sections en cartes empilées | Infos (À propos), Projets (avec onglets), Activité, Expérience tech, Formation, Compétences, Recommandations | `app/(public)/in/[pseudo]/page.tsx` |
| Crayon de modification sur son profil | Crayon → `/profil/modifier` | `app/(app)/profil/modifier/page.tsx` |

## 5. Réseau — `/reseau`

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Colonne gauche « Gérer mon réseau » | Abonnés, Abonnements (compteurs et listes) | `app/(app)/reseau/page.tsx` |
| Invitations | — (pas de demandes de connexion : abonnement à sens unique) | — |
| Grille « Personnes que vous pourriez connaître » | Grille de cartes : bannière, avatar, nom, titre, raison (même école, mêmes projets commentés, même domaine), « + Suivre » | `components/reseau/` |

## 6. Messagerie

### 6.1 Panneau ancré (toutes les pages, ordinateur)

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Barre « Messagerie » en bas à droite, ~288 px | Identique | `components/messagerie/panneau-ancre.tsx` |
| Avatar avec point de présence, titre | Identique | idem |
| « … » (Non lus, Archivés, Réglages) | Identique | idem |
| Icône Nouveau message (crayon) | Identique : champ « Saisir un nom », autocomplétion limitée à `contacts_possibles` | `components/messagerie/` |
| Chevron replier / déplier | Identique | idem |
| « Rechercher dans les messages » + filtres | Identique ; filtres Tous, Non lus, Recruteurs, Archivés | idem |
| Ligne : avatar 56 px, présence, nom (gras si non lu), date à droite | Identique ; date = heure aujourd'hui, jour cette semaine, sinon « 30 nov. » | idem |
| Aperçu sur 2 lignes (« Vous : … », « X a envoyé un post ») | Identique (vue `conversations_liste`) | idem |
| Point bleu de non lu | Point **violet** | idem |
| Survol : Archiver, Marquer comme non lu, Sourdine, Supprimer | Identique | idem |

### 6.2 Fenêtres de discussion

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Fenêtre à gauche du panneau (~336 × 400 px) | Identique, jusqu'à 3 côte à côte, puis bulles d'avatar empilées | `components/messagerie/` |
| En-tête : avatar + présence, nom, titre, « … », Réduire, Fermer | Identique ; « … » = Voir le profil, Sourdine, Archiver, Bloquer, Signaler | idem |
| Messages groupés par jour, série regroupée | Identique (« Aujourd'hui », « Hier », « 30 nov. ») | idem |
| Heure au survol | Identique | idem |
| Liens cliquables, aperçu | Identique ; carte terminal pour GitHub | idem |
| Post partagé | Carte « X a envoyé un post » avec la carte du projet | idem |
| — | Carte « Choisir un créneau » (échange) ; carte « Recommandation reçue » → `/demandes` | idem |
| Réactions emoji | 👍 ❤️ 😂 😮 👏 🚀 (`reactions_messages`) | idem |
| Supprimer son message | « Message supprimé » | idem |
| « Vu » (petit avatar) | Petit avatar sous le dernier message lu (`participants.dernier_lu_at`) | idem |
| « X écrit… » | Identique (Supabase Broadcast, rien n'est enregistré) | `lib/realtime/` |
| Zone de saisie extensible, Entrée / Maj + Entrée | Identique | `components/messagerie/` |
| Emoji, pièce jointe, GIF | Emoji (emoji-mart), **« Partager un projet »** (pas de pièces jointes : hors V1) | idem |
| Bouton 👍 rapide | Identique → aperçu « Vous : 👍 » | idem |
| Envoyer actif dès qu'il y a du texte | Identique ; envoi optimiste, « Réessayer » si échec | idem |

### 6.3 Page complète — `/messagerie`

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Deux volets : liste à gauche, conversation à droite | Identique, mêmes filtres et même recherche | `app/(app)/messagerie/page.tsx` |
| Vue mobile | Même page, une colonne | idem |

## 7. Notifications — `/notifications`

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Onglets Tout / Mes posts / Mentions | **Tout / Mes projets / Recommandations** | `app/(app)/notifications/page.tsx` |
| Non lues sur fond teinté | Fond violet très clair pour les non lues | `components/notifications/` |
| Pastille rouge de la cloche | Identique, temps réel | `components/notifications/cloche.tsx` |
| Réglages des notifications | Lien « Gérer mes e-mails » → `/reglages` | idem |

## 8. Talents (= Emplois) — `/talents`

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Filtres en pilules en haut | Domaine, contrat, ville, disponibilité, stack (professionnels uniquement) | `app/(app)/talents/page.tsx` |
| Liste de cartes à gauche | Cartes des juniors visibles, avec les éléments du tri (dernière activité, inscription, nb de recommandations affichées) | idem |
| Détail de l'offre à droite | **Aperçu du profil sélectionné** à droite (`?selection=`) | idem |
| Tri « Pertinence / Date » | « Plus récents » (défaut) / « Plus recommandés », règles fixes, lien « Comment cette liste est ordonnée » | idem, `lib/regles/ordre-talents.ts` |

## 9. Page projet — `/projet/[id]`

| LinkedIn | Chez nous | Fichier |
|---|---|---|
| Post ouvert en grand | Le post en grand, lisible déconnecté | `app/(public)/projet/[id]/page.tsx` |
| — | Déclarations du junior : « Ce que j'ai fait moi-même », « Ce que je veux faire relire », « Comment je l'ai construit » | idem |
| Commentaires | Commentaires + réponses sur un niveau | `components/post/` |
| — | Bloc « Ce projet t'a convaincu ? » : Recommander (corail), Proposer un échange (vert d'eau) | `components/portes/` |

## 10. Mobile (< 768 px)

| LinkedIn (app mobile) | Chez nous | Fichier |
|---|---|---|
| Barre d'onglets en bas : Accueil, Réseau, Publier, Notifications, Emplois | **Accueil, Réseau, Publier, Notifications, Messagerie** | `components/layout/barre-onglets-mobile.tsx` |
| Une colonne | Une colonne ; panneau ancré masqué, `/messagerie` en plein écran | `app/(app)/layout.tsx` |

## 11. Éléments transverses

| Élément | Règle | Fichier |
|---|---|---|
| Toasts | Confirmation discrète en bas à gauche | `components/ui/toast.tsx` |
| Squelettes de chargement | Classe `.squelette`, fichiers `loading.tsx` | `app/globals.css` |
| États vides | Illustrés et encourageants (« Publie ton premier projet ») | pages concernées |
| Confettis | Discrets, à la première porte ouverte | `components/portes/` |
| Animations | Framer Motion, coupées si `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`) | `components/fournisseurs/fournisseurs.tsx` |
| Accessibilité | Contraste AA, focus visible, navigation clavier, libellés `aria-*` | partout |
| Pas de mode sombre, pas de stories, pas de vidéo verticale | Hors V1 | — |
