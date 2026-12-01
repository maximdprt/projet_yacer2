# Prompt final : construire et déployer la V1 du réseau social des juniors tech

> À coller tel quel au début d'une nouvelle session Claude Code, dans un dossier vide.
> Cadrage : Maxim Duprat (CTO). Équipe : Corentin Ballonad (CEO), Clément Cochod (CFO).
> Sources du cadrage : le cahier des charges V1.1, le livrable du jour 2 « Analyse du marché et cadre légal », les slides « Construire un bon MVP », et les décisions prises en conversation.
> Nom de l'app : **aucun pour l'instant**. Dans le code, utilise le nom de code `porte` ; dans l'interface, affiche « [Nom] » (une seule constante `APP_NAME`).

---

## 0. Ta mission

Tu construis **tout le projet, seul et de bout en bout** : un réseau social qui **reprend l'interface de LinkedIn** (même structure, mêmes emplacements, mêmes réflexes), avec une identité **plus tech et plus chaleureuse, dans l'esprit de TikTok ou d'Instagram, tout en restant très professionnelle**. Tu fais aussi son backend complet, ses automatisations et sa **mise en ligne en production**.

**Contraintes :**
- **100 % gratuit**, et aucune carte bancaire. Si une fonctionnalité exige un service payant, tu ne la construis pas et tu le notes dans `DECISIONS.md`.
- **Entièrement automatique.** Tu ne me demandes rien, sauf le seul élément de la section 0.3. Tu enchaînes les étapes, tu testes, tu corriges et tu déploies. Tu t'arrêtes seulement :
  - si un accès est vraiment bloqué ;
  - si une action irréversible non prévue ici est nécessaire ;
  - après 3 échecs de suite sur la même erreur, avec une explication en 5 lignes.
- **Pas d'IA dans l'app.** Aucun résumé, aucune suggestion, aucun tri par IA. Pas de Discord, pas de n8n, pas de Docker en local, pas de jeton GitHub : les projets ne sont que des **liens** GitHub.

### 0.1 Méthode du cours
- **10/80/10** : ce document est le cadrage humain (les premiers 10 %). Les agents produisent (80 %). L'agent auditeur vérifie à chaque étape, puis je relis le rapport final (les derniers 10 %). Écris du code simple, lisible et commenté en français : je dois pouvoir l'expliquer au jury.
- **Une fonctionnalité à la fois**, dans l'ordre du plan (section 13). Les étapes du RAT viennent en premier : si le temps manque, on coupe par la fin.
- **Registre des décisions** : chaque choix ajoute une ligne à `DECISIONS.md` (date, décision, raison, alternatives écartées, auteur). Une décision abandonnée est barrée, jamais effacée.
- **Ne jamais inventer** : pas de fausse librairie, pas de faux chiffre. Vérifie la doc à jour de Next.js, Supabase et Vercel avant de coder.
- **Simplicité** : une seule file de tâches pour tout l'arrière-plan, pas un script par cas.
- **Contexte court** : `CLAUDE.md` fait moins de 150 lignes.

### 0.2 L'équipe d'agents (sous-agents Claude Code)

Ta première action est de créer `.claude/agents/`, avec un fichier par agent. Tu es l'**orchestrateur** : tu découpes, tu délègues, tu lances en parallèle ce qui ne touche pas les mêmes fichiers, tu intègres et tu commites.

| Agent | Rôle |
|---|---|
| `architecte-bdd` | Migrations, fonctions, triggers, RLS, Realtime, pg_cron, tests pgTAP |
| `dev-back` | Server Actions, routes API, worker de la file de tâches, e-mails |
| `dev-front` | Interface façon LinkedIn, messagerie, design system, animations, accessibilité |
| `testeur` | Vitest, Playwright, données de test ; lance toute la suite et rapporte les échecs avec leur cause |
| `auditeur` | **Indépendant, en lecture seule** : sécurité (clés, RLS, entrées), règles légales (section 3), fidélité à l'interface LinkedIn (section 6). Il rend « OK » ou une liste de corrections, sans jamais corriger lui-même |
| `ops` | Supabase, Vercel, GitHub, GitHub Actions, secrets, sauvegardes |

**Une étape n'est terminée que si `testeur` est au vert et que `auditeur` dit « OK ».**

Ajoute aussi :
- `.claude/settings.json` : autorisations pour les commandes du projet (`npm`, `npx`, `node`, `git`, `gh`, `supabase` via `npx supabase`, `vercel`, `openssl`), et un refus de lire tout fichier hors du projet ;
- un hook avant chaque `git commit` qui lance `scripts/verifier-secrets.sh` et bloque le commit si une clé apparaît.

### 0.3 Mise en place : une seule chose à me demander
- **GitHub, Supabase et Vercel sont déjà connectés** dans cette session. Vérifie-le avec tes outils, sans exécuter de commande de connexion. Si un accès manque vraiment, dis-moi lequel en une ligne.
- **La seule chose que je fournis : un mot de passe d'application Gmail**, qui permet à l'app hébergée d'envoyer les e-mails de connexion et les notifications. Une connexion Gmail dans Claude ne sert pas à l'app en ligne.
  1. Tu génères `.env.local` à partir de `.env.example`.
  2. Tu remplis toi-même tous les secrets aléatoires avec `openssl rand`.
  3. Tu me demandes de coller moi-même `SMTP_USER`, `SMTP_PASSWORD` et `CONTACT_EMAIL` dans le fichier, jamais dans le chat. Indique-moi le lien : https://myaccount.google.com/apppasswords (la validation en deux étapes doit être activée).
  4. Tu attends « c'est prêt », puis tu ne me demandes plus rien.

---

## 1. Le projet

### Problème
Côté junior : « Je suis en école d'info, je n'ai pas de réseau, j'envoie des dizaines de candidatures sans réponse, et je n'ai que 3 mois en CFA sans employeur avant de perdre ma place. » (article L6222-12-1 du Code du travail). Sur La bonne alternance, les candidatures ont augmenté de 156,7 % entre avril et septembre 2026 par rapport à 2025. Postuler davantage n'aide pas : ce qui manque au junior, c'est un lecteur pour son travail.

### Solution
Un réseau social façon LinkedIn, réservé à la tech :
- les juniors publient leurs projets, toujours avec le lien GitHub ;
- des pros en poste les relisent et les conseillent en commentaire ;
- un pro convaincu ouvre une porte : il **recommande** le junior, ou lui **propose un échange** ;
- les recommandations, rattachées au projet relu, rendent le junior plus visible des recruteurs.

Promesse : **« Un projet relu. Une porte qui peut s'ouvrir. »**

### Le trou du marché (livrable du jour 2)
- **LinkedIn** : le junior sans connexions doit solliciter seul, et les recommandations ne sont rattachées à aucune preuve.
- **Mentorat** (ADPList, MentorCruise, DEMA1N, My Job Glasses) : des conseils, mais pas de recommandation interne traçable.
- **Cooptation** (Keycoopt, COOP-TIME) : on recommande des personnes qu'on connaît déjà.
- **Offres d'emploi et espaces carrières** (JobTeaser, Welcome to the Jungle, HelloWork, La bonne alternance) : ils diffusent des offres, sans relire le travail du junior.

**Notre différence** : le même pro relit un projet réel, puis recommande le junior. La recommandation est **attachée à une preuve relue**.

### Qui paie (hors V1)
- Les écoles : une licence de 2 000 à 5 000 € par an (hypothèse).
- Les entreprises : entre 500 et 1 500 € par alternant embauché (hypothèse).
- **Le junior ne paie jamais** (L5321-3). **Les pros ne sont jamais payés par la plateforme.**

### Hypothèses et RAT

| # | Hypothèse | Risque (impact × incertitude, chacun sur 5) |
|---|---|---|
| H1 | Des pros relisent le projet d'un inconnu et lui ouvrent une porte | **20, la plus risquée** |
| H2 | Une école paie pour un outil qui prouve le nombre de ses élèves placés | 15 |
| H3 | Les juniors sans alternance publient un projet et attendent un retour | 10 |
| H4 | On sait construire le parcours en 4 jours | 4 |

**RAT** : 10 vrais projets devant 10 vrais pros. Il est réussi si au moins 1 pro recommande ou propose un échange avant le jour 5. Seuils de référence : un conseil en moins de 72 h, au moins 1 porte, au moins 50 % de vraies discussions.
- L'app mesure toute seule ces chiffres (`stats_rat()`), et l'équipe les reçoit chaque matin par e-mail.
- **L'objectif de la V1 est un produit qui fonctionne de bout en bout.**

**Parcours du RAT** : le junior publie → un pro commente → le pro recommande ou propose un échange → le junior accepte → la porte est ouverte, et ils discutent dans la messagerie.

---

## 2. Décisions de produit

### Comptes
1. **Un seul type de compte, le « membre »**, comme sur LinkedIn. Son statut vaut `en_recherche` (junior), `en_alternance` (placé, validé par l'école) ou `en_poste` (pro).
2. **Badge « Pro vérifié »** : posé automatiquement pour un pro invité par l'équipe (`/api/ops/inviter-pro` ou `scripts/admin.ts`), à la main pour les autres. Seul un pro vérifié peut recommander ou proposer un échange.
3. **Interrupteur « Je recrute »** pour un membre en poste : badge sur le profil et accès à la page Talents.
4. **Écoles** (page, administrateurs, rattachement par code d'invitation) et **entreprises** (fiche minimale).
5. **Pas d'écran admin** : `scripts/admin.ts` (`verifier-pro`, `inviter-pro`, `ajouter-admin-ecole`, `traiter-signalement`, `purger-demo`).
6. **Données minimales** :
   - pas de date de naissance, d'adresse, de nationalité ;
   - la photo est facultative : on prend l'avatar GitHub (`https://github.com/<pseudo>.png`) ou on affiche les initiales ;
   - la ville est la seule localisation.

### Les posts (= les projets)
7. **Un post est toujours un projet** : titre, texte, **lien GitHub obligatoire**, lien de démo facultatif, stack (tags), « Ce que j'ai fait moi-même », « Ce que je veux faire relire », « Comment je l'ai construit » (`sans_ia`, `avec_ia` ou `les_deux`, avec un badge neutre : l'IA n'est jamais pénalisée), et l'onglet de rangement.
8. **GitHub = des liens uniquement.**
   - Aucun appel à l'API GitHub, aucun jeton, rien du dépôt n'est stocké.
   - On vérifie seulement le format de l'URL (`https://github.com/<owner>/<repo>`).
   - On affiche une carte de lien façon terminal (owner/repo) avec l'image d'aperçu publique `https://opengraph.githubassets.com/1/<owner>/<repo>`, chargée par le navigateur. Si elle ne charge pas, on affiche la carte sans image.
9. **Modifier et supprimer** sont permis.
10. **Onglets** : le junior crée ses propres onglets sur son profil, avec un nom libre et un ordre.

### Interactions (comme LinkedIn)
11. **Réactions** : J'aime, avec un compteur public.
12. **Commentaires** sur un niveau de réponse. Un pro vérifié porte le badge « Pro · poste, entreprise ».
13. **Republier** : le post apparaît dans le fil des abonnés de celui qui republie, avec la mention « Karim a republié ».
14. **Envoyer** : partager le post dans la messagerie. La conversation affiche alors « X a envoyé un post », avec une carte du projet.
15. **Recommander** (la porte n° 1) :
    - **Qui** : un pro vérifié qui a commenté ce projet. `projet_id` est obligatoire.
    - **Contenu** : un texte (300 caractères maximum), un poste visé (facultatif) et une case « transmettre à mon entreprise ».
    - **Rien n'est envoyé automatiquement** (RGPD). Le junior reçoit une demande avec deux choix :
      - **afficher** la recommandation sur son profil ;
      - **accepter la transmission**, dont le texte dit exactement qui reçoit quoi et pourquoi.
    - **Après l'accord** :
      - le pro reçoit la fiche récapitulative par e-mail ;
      - l'accord est enregistré dans `consentements` ;
      - le junior peut le retirer à tout moment.
    - **Une recommandation par pro et par junior.**
16. **Proposer un échange** (la porte n° 2) : mêmes conditions. Le pro écrit un message avec son lien de prise de rendez-vous. Ça ouvre une conversation dans la messagerie, avec une carte « Choisir un créneau ».
17. **Suivre** : abonnement à sens unique. La page **Réseau** liste les abonnés, les abonnements et des suggestions selon des règles simples : même école, même domaine, ou des personnes qui ont commenté les mêmes projets.

### Fil, talents, notifications
18. **Fil** : les posts et republications des membres suivis, de mes domaines et de mon école, **du plus récent au plus ancien**. Aucun algorithme qui choisirait quels juniors montrer.
19. **Talents** (pour les membres en poste, à la place de « Emplois » sur LinkedIn) :
    - des filtres professionnels (domaine, contrat, ville, disponibilité, stack) ;
    - deux tris fixes et affichés, « Plus récents » (par défaut) et « Plus recommandés » (section 8) ;
    - aucune IA, aucune note.
20. **Notifications** : une page avec des onglets (Tout, Mes projets, Recommandations), la pastille de la cloche, et des e-mails selon les préférences du membre.

### Messagerie (exactement comme LinkedIn)
21. Voir la section 7, qui la décrit en détail.
22. **Qui peut écrire à qui** :
    - un membre en poste peut écrire à un junior qui a activé « Visible et joignable par les recruteurs » ;
    - un junior peut écrire à un pro qui a interagi avec lui (commentaire, porte, abonnement réciproque) ;
    - deux membres qui se suivent mutuellement peuvent s'écrire ;
    - tout le monde peut répondre dans une conversation déjà ouverte.

    Chaque conversation a des boutons Bloquer et Signaler.

### Profil (comme LinkedIn, centré sur la tech)
23. **Mise en page** :
    - bannière ;
    - avatar rond qui chevauche la bannière, avec un anneau de couleur selon le statut ;
    - nom, titre, ville, école, nombre d'abonnés ;
    - boutons « Message », « Suivre », « Recommander » et « Plus » ;
    - boutons de liens : CV (un lien), GitHub, LinkedIn, portfolio ;
    - un encadré « Ouvert à » (alternance, stage ou CDI, avec les domaines) ;
    - sections : **Infos** (À propos), **Projets** (avec les onglets), **Activité**, **Expérience tech**, **Formation**, **Compétences**, **Recommandations**.
24. **Visibilité choisie et réversible** :
    - le portfolio public montre le nom, le titre, les projets et les recommandations affichées ;
    - le lien du CV n'est visible que par les membres connectés ;
    - « Visible et joignable par les recruteurs » est désactivable à tout moment ;
    - « Profil masqué » retire le profil du fil et de la recherche ;
    - « Afficher mon statut en ligne » est activé par défaut et désactivable.

### Espace école (on l'améliorera après la V1)
25. **Tableau de bord** : élèves, portes ouvertes, alternances signées, taux de placement calculé par le code, et invitation de la promo.
26. **Preuves de signature** :
    - PDF dans un bucket privé, lisible par l'élève et les administrateurs de son école ;
    - validation qui passe l'élève à `en_alternance` ;
    - fichier supprimé 12 mois après la validation ;
    - annonce dans le fil seulement si l'élève l'accepte.

### Connexion et réglages
27. **Lien magique par e-mail** avec Supabase Auth (SMTP Gmail), sans mot de passe stocké. Inscription en 3 écrans, avec l'acceptation horodatée des règles et de la confidentialité.
28. **Réglages** : visibilité, statut en ligne, consentements, préférences d'e-mails, export JSON, suppression du compte.

---

## 3. Règles absolues (livrable « Analyse du marché et cadre légal »)

### T : technique
1. **Pas d'hébergement de code ni de fichiers de projet.** Seule exception : les preuves de signature, dans un bucket privé.
2. **Vercel et Supabase, pas de VPS.** Les secrets restent dans `.env.local` (non commité), dans les variables Vercel, dans les secrets GitHub Actions et dans Supabase Vault.
3. **RLS sur chaque table dès sa création.** La clé `service_role` n'est utilisée que côté serveur.

### L1 : RGPD
4. **Registre par finalité** (`docs/rgpd/registre.md`) : compte, publication, interactions, recommandation et transmission, messagerie et présence en ligne, visibilité recruteurs, école et preuves, e-mails, sauvegardes.
5. **Consentement spécifique pour la transmission** (destinataire nommé, contenu, finalité, date). **Aucun envoi automatique au clic du pro.** Pas de collecte ni d'export en masse.
6. **Durées de conservation**, appliquées automatiquement :
   - compte inactif depuis 2 ans : prévenance, puis suppression 30 jours plus tard ;
   - preuve : 12 mois ;
   - signalements traités et tâches terminées : 12 mois ;
   - notifications lues : 6 mois ;
   - sauvegardes : 8 semaines ;
   - messages : supprimés avec le compte.
7. **Export JSON et suppression du compte** en libre-service.
8. **Aucun traceur non indispensable** : pas de bannière de cookies nécessaire.
9. **Sous-traitants** : Supabase (région UE), Vercel, Google (envoi des e-mails), GitHub. Crée aussi `docs/rgpd/aipd-pre-analyse.md`.
10. **Les sauvegardes sont chiffrées.**

### L2 : AI Act
11. **Aucune IA dans l'app.** Aucun matching, aucune note, aucun tri ni aucune sélection de juniors par un système automatisé. Les tris de la page Talents sont des règles fixes, publiées, et c'est le recruteur qui décide.

### L3 : droit du travail
12. **Gratuit pour le junior**, sans boost payant. **Aucun versement de la plateforme aux pros.**
13. **Non-discrimination** : des filtres professionnels uniquement, et une information préalable sur les méthodes (`/comment-ca-marche`).
14. **Aucune promesse sur les aides à l'embauche.**
15. **Modération (DSA)** : une page `/regles`, un bouton Signaler sur les posts, commentaires, profils et messages, et une alerte e-mail à l'équipe pour chaque signalement.

### Sécurité et qualité
16. Validation Zod côté serveur. Les textes s'affichent en texte brut ou en Markdown nettoyé.
17. **Limites anti-abus en base** :
    - 10 projets par jour ;
    - 60 commentaires par heure ;
    - 50 messages par heure ;
    - 20 nouvelles conversations par jour ;
    - `EMAIL_DAILY_LIMIT` e-mails par jour.
18. **Données de démo fictives**, marquées `demo = true`.

---

## 4. Stack 100 % gratuite

| Brique | Choix | Limites de l'offre gratuite |
|---|---|---|
| Application | Next.js (dernière version stable), App Router, TypeScript strict, Server Actions | — |
| Interface | Tailwind CSS, shadcn/ui, Lucide, **Framer Motion** (animations), **emoji-mart** (sélecteur d'emojis, licence MIT), police Inter + JetBrains Mono pour les éléments tech | — |
| Hébergement | Vercel Hobby, adresse en `*.vercel.app` | Usage non commercial ; tâches Vercel limitées à une par jour, donc on planifie dans Supabase |
| Base, auth, fichiers, temps réel | Supabase Free, région UE | 500 Mo de base, 1 Go de fichiers ; pause après 7 jours sans activité (le worker appelé chaque minute l'évite) ; pas de sauvegarde automatique (on les fait nous-mêmes) |
| Temps réel | Supabase Realtime : changements de la base (messages), **Presence** (en ligne), **Broadcast** (« écrit… ») | 200 connexions simultanées |
| Tâches planifiées | Supabase Cron (`pg_cron` + `pg_net`) | — |
| E-mails | Gmail, SMTP `smtp.gmail.com:465` (Supabase Auth + Nodemailer) | Environ 500 par jour : `EMAIL_DAILY_LIMIT=400` |
| CI/CD, sauvegardes, surveillance | GitHub Actions (dont `supabase start` pour les tests de base, sans Docker local) | 2 000 minutes par mois |
| Alertes de l'équipe | E-mail à `CONTACT_EMAIL`, plus les notifications d'échec de GitHub Actions | — |
| Tests | Vitest, pgTAP, Playwright | — |

`.env.example` :

```
NEXT_PUBLIC_APP_NAME=[Nom]
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_DB_PASSWORD=
SUPABASE_PROJECT_REF=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=
EMAIL_DAILY_LIMIT=400
CONTACT_EMAIL=
WORKER_SECRET=
OPS_SECRET=
BACKUP_ENCRYPTION_KEY=
```

Arborescence :

```
.claude/agents/   .claude/settings.json
.github/workflows/   ci.yml, migrations.yml, smoke.yml, sauvegarde.yml, surveillance.yml
app/
  (public)/       accueil, /in/[pseudo], /projet/[id], /comment-ca-marche, /regles, /confidentialite, /mentions-legales
  (auth)/         connexion, callback, inscription
  (app)/          fil, reseau, talents, messagerie, notifications, demandes, reglages, profil/modifier
  (ecole)/ecole/
  api/worker/     file de tâches (appelée par pg_cron)
  api/ops/        sante, stats, inviter-pro (protégées par OPS_SECRET)
components/
  layout/         barre du haut, colonnes
  post/           carte de post, composeur, carte GitHub
  messagerie/     panneau ancré, fenêtres de discussion, page complète
  profil/  reseau/  ui/
lib/  supabase/  taches/  emails/  regles/  validation/  realtime/
supabase/  migrations/  tests/  seed.sql
scripts/   admin.ts, verifier-secrets.sh, sauvegarde.sh, restauration.sh
tests/
docs/      PROMPT_V1.md, automatisations.md, interface.md, rgpd/
CLAUDE.md  DECISIONS.md  README.md  RAPPORT_FINAL.md  .env.example
```

---

## 5. Modèle de données

Clés en `uuid`, horodatage `timestamptz default now()`, noms en français sans accents.

```
profils           id (= auth.users.id), pseudo unique, prenom, nom, titre, ville, banniere_couleur,
                  statut (en_recherche | en_alternance | en_poste), pro_verifie, recrute,
                  recherche_contrats text[], domaines text[], disponibilite, a_propos,
                  competences text[], github_pseudo, linkedin_url, portfolio_url, cv_url,
                  ecole_id, entreprise_id, poste, visible_recruteurs, profil_masque,
                  afficher_en_ligne bool default true, vu_en_ligne_at, digest_quotidien,
                  prefs_emails jsonb, regles_acceptees_at, derniere_activite_at, demo, created_at
ecoles            id, nom, ville, code_invitation unique
ecole_admins      ecole_id, profil_id
entreprises       id, nom, site_url
formations        id, profil_id, ecole_nom, diplome, debut, fin
experiences       id, profil_id, titre, organisation, type, debut, fin, stack text[], description
invitations       id, email, prenom, entreprise, poste, domaines text[], invite_par, statut, created_at
onglets           id, profil_id, nom, ordre
projets           id, auteur_id, onglet_id, titre, texte, github_url, demo_url, stack text[],
                  fait_moi_meme, a_relire, construit_avec, premier_conseil_at, demo, created_at, updated_at
republications    id, profil_id, projet_id, commentaire null, created_at
likes             projet_id, profil_id, created_at
commentaires      id, projet_id, auteur_id, parent_id, contenu, created_at
portes            id, type (recommandation | echange), pro_id, junior_id, projet_id, message, lien_rdv,
                  poste_vise, transmission_demandee, affichee, statut, created_at, repondu_at
consentements     id, profil_id, type, porte_id, destinataire, contenu, finalite, accorde, created_at
abonnements       suiveur_id, suivi_id, created_at
conversations     id, created_at, dernier_message_at
participants      conversation_id, profil_id, dernier_lu_at, archivee bool, sourdine bool, bloque bool
messages          id, conversation_id, auteur_id, contenu, type (texte | like | post | echange | systeme),
                  projet_id null, porte_id null, supprime bool default false, created_at
reactions_messages message_id, profil_id, emoji, created_at
notifications     id, profil_id, type, donnees jsonb, lu, created_at
preuves           id, etudiant_id, ecole_id, entreprise_nom, date_debut, fichier_chemin, statut,
                  valide_par, valide_at, annonce_acceptee
signalements      id, auteur_id, cible_type, cible_id, raison, statut, created_at
taches            id, type, donnees jsonb, statut, tentatives, prochaine_tentative_at,
                  derniere_erreur, cle_unicite unique, created_at, termine_at
```

Une vue `conversations_liste` renvoie, pour l'utilisateur connecté et par conversation : l'interlocuteur, le dernier message (avec « Vous : » ou le prénom, ou « X a envoyé un post »), la date, le nombre de non lus et le drapeau d'archive.

**Fonctions SQL** (testées) : `peut_ouvrir_porte`, `peut_ecrire`, `ouvrir_ou_trouver_conversation(a, b)`, `talents(filtres, tri)`, `stats_ecole`, `stats_rat`, `exporter_mes_donnees`, `prendre_taches(n)` (avec `FOR UPDATE SKIP LOCKED`).

**RLS** : mêmes principes partout. Le public lit le contenu public au travers des vues `profils_publics` et `projets_publics`, qui excluent le CV, les préférences et les profils masqués. L'écriture est réservée au propriétaire.
- **Messages, participants et réactions** : seulement les participants. Une nouvelle conversation n'est possible que si `peut_ecrire`. Un membre bloqué ne peut plus écrire.
- **Portes** : visibles publiquement si `affichee`. Créées seulement si `peut_ouvrir_porte`. Le junior ne modifie que `affichee` et `statut`.
- **`consentements`** : en ajout seul.
- **`taches`, `invitations` et `signalements`** (en lecture) : `service_role` uniquement.
- **Preuves** : l'élève et les administrateurs de son école.

**Un test pgTAP par politique.**

---

## 6. L'interface : LinkedIn, en plus tech et plus chaleureux

Avant de coder l'interface, `dev-front` écrit `docs/interface.md` : pour chaque écran de LinkedIn ci-dessous, l'équivalent chez nous, élément par élément. **Règle d'or : un utilisateur de LinkedIn doit trouver chaque chose au même endroit sans réfléchir.**

### 6.1 Structure reprise de LinkedIn
- **Barre du haut** (fixe, blanche) :
  - logo « [Nom] » et champ de recherche à gauche ;
  - à droite, des icônes avec leur libellé dessous : **Accueil**, **Réseau**, **Talents** (si en poste ; c'est l'équivalent de « Emplois »), **Messagerie**, **Notifications** (avec pastilles rouges de non lus), **Vous** (avatar et menu : voir mon profil, réglages, déconnexion), et **Écoles** pour un administrateur d'école.
- **Accueil (fil)**, sur 3 colonnes :
  - **à gauche**, la carte profil (bannière, avatar, nom, titre), puis « Vues du profil » et « Recommandations reçues », puis les raccourcis « Mes projets », « Demandes » et « Enregistrés » ;
  - **au centre**, le composeur « Commencer un post » (avatar et champ arrondi). Il ouvre une fenêtre façon LinkedIn, avec les boutons « Lien GitHub », « Démo », « Stack » et « Onglet ». Sous le composeur, un séparateur « Trier par : Récents », puis les posts ;
  - **à droite**, « Juniors recommandés cette semaine », « Ajouter à votre fil » (suggestions à suivre) et le pied de page (liens légaux).
- **Carte de post** :
  - avatar, nom, badge, titre, date relative, menu « … » (Enregistrer, Copier le lien, Signaler), bouton « + Suivre » ;
  - texte avec « … voir plus » ;
  - carte GitHub, tags de stack ;
  - ligne de compteurs (« 12 · 4 commentaires · 2 republications ») ;
  - barre d'actions : **J'aime**, **Commenter**, **Republier**, **Envoyer**, et **Recommander** si autorisé.
- **Profil** (`/in/[pseudo]`, comme l'URL de LinkedIn) : la mise en page de la décision 23, avec des sections en cartes empilées, et un crayon pour modifier sur son propre profil.
- **Réseau** : abonnés, abonnements, suggestions en grille de cartes (bannière, avatar, nom, titre, « + Suivre »).
- **Notifications** : liste avec onglets (Tout, Mes projets, Recommandations), non lues sur fond légèrement teinté.
- **Talents** : filtres en pilules en haut, liste de cartes à gauche, aperçu du profil sélectionné à droite (comme la page Emplois de LinkedIn).
- **Page projet** (`/projet/[id]`) : le post en grand, les déclarations du junior, les commentaires et le bloc « Ce projet t'a convaincu ? ».

### 6.2 Identité : tech, chaleureuse, très pro
- **Plus tech** :
  - carte GitHub façon terminal (fond sombre, police JetBrains Mono, `owner/repo`) ;
  - tags de stack en police monospace, chacun avec sa couleur ;
  - badge « Construit avec l'IA » ou « Sans IA ».
- **Plus chaleureuse, dans l'esprit TikTok et Instagram** :
  - **avatars avec un anneau de couleur** selon le statut (violet : en recherche ; vert d'eau : en alternance ; ambre : pro), comme les anneaux de stories ;
  - coins arrondis à 16 px ;
  - micro-animations Framer Motion : petit rebond sur J'aime, apparition douce des posts, transitions entre pages, retour visuel à chaque clic ;
  - réactions emoji dans la messagerie ;
  - squelettes de chargement, notifications « toast », confettis discrets à la première porte ouverte ;
  - états vides illustrés et encourageants (« Publie ton premier projet »).
- **Très pro** :
  - fonds blancs, beaucoup d'espace, une seule couleur d'accent par élément ;
  - pas de stories, pas de vidéo verticale, pas de défilement infini addictif (pagination « Voir plus ») ;
  - pas de compteurs mis en avant pour les juniors.
- **Couleurs** :

  | Rôle | Couleur | Fond clair | Texte sur fond clair |
  |---|---|---|---|
  | Principale | violet `#534AB7` | `#EEEDFE` | `#3C3489` |
  | Recommandation | corail `#D85A30` | `#FAECE7` | `#712B13` |
  | Échange et succès | vert d'eau `#1D9E75` | `#E1F5EE` | `#085041` |
  | Pro | ambre | `#FAEEDA` | `#633806` |
  | Accents | rose | `#FBEAF0` | `#72243E` |

  Fond de page `#F4F2EE`, comme LinkedIn.
- **Accessibilité** : contraste AA, focus visible, clavier, `prefers-reduced-motion` respecté (animations coupées).
- **Responsive** : 3 colonnes sur ordinateur, une seule sur mobile, avec une barre d'onglets en bas (Accueil, Réseau, Publier, Notifications, Messagerie), comme l'app mobile LinkedIn.

---

## 7. La messagerie (exactement comme LinkedIn)

### 7.1 Le panneau ancré (sur toutes les pages, ordinateur)
- **Une barre « Messagerie » ancrée en bas à droite**, d'environ 288 px de large. Elle contient :
  - à gauche, l'avatar de l'utilisateur, avec son point de présence ;
  - le titre « Messagerie » ;
  - à droite, le bouton « … » (Non lus, Archivés, Réglages de la messagerie), l'icône **Nouveau message** (crayon) et un chevron pour replier ou déplier.
- **Déplié**, le panneau montre :
  - un champ « Rechercher dans les messages », avec une icône de filtres (Tous, Non lus, Recruteurs, Archivés) ;
  - **la liste des conversations** ; chaque ligne contient :
    - un avatar rond de 56 px ;
    - un **indicateur de présence** : point vert plein si la personne est en ligne, anneau vert si elle était active il y a moins de 15 minutes, rien sinon (ou si elle a masqué son statut) ;
    - le nom (en gras si non lu) et la date à droite : l'heure si c'est aujourd'hui, le jour si c'est cette semaine, sinon « 30 nov. » ;
    - un aperçu sur 2 lignes maximum : « Vous : 👍 », « Sacha : Ok merci… », ou « Louise a envoyé un post » ;
    - un point violet si non lu ;
  - au survol d'une ligne : Archiver, Marquer comme non lu, Mettre en sourdine, Supprimer.
- **Nouveau message** ouvre une fenêtre avec un champ « Saisir un nom » (autocomplétion, limitée aux personnes que `peut_ecrire` autorise).

### 7.2 Les fenêtres de discussion
- Un clic sur une conversation ouvre **une fenêtre ancrée à gauche du panneau** (environ 336 px de large et 400 px de haut). On peut ouvrir **jusqu'à 3 fenêtres côte à côte**. Au-delà, les plus anciennes deviennent des **bulles d'avatar** empilées.
- **En-tête** : avatar avec présence, nom, titre, et les boutons « … » (Voir le profil, Sourdine, Archiver, Bloquer, Signaler), Réduire et Fermer.
- **Fil de la discussion** :
  - messages groupés par jour (« Aujourd'hui », « Hier », « 30 nov. ») ;
  - nom et avatar au premier message d'une série, puis les messages suivants regroupés ;
  - heure au survol ;
  - liens cliquables, avec un aperçu propre pour GitHub (carte façon terminal) ;
  - **cartes spéciales** : projet envoyé (« X a envoyé un post », avec la carte du projet), proposition d'échange (bouton « Choisir un créneau »), recommandation reçue (lien vers `/demandes`) ;
  - **réactions emoji** sur un message (👍 ❤️ 😂 😮 👏 🚀), et suppression de son propre message (« Message supprimé ») ;
  - **« Vu »** : le petit avatar du destinataire sous le dernier message qu'il a lu ;
  - **« Sacha écrit… »** en temps réel.
- **Zone de saisie** :
  - champ qui s'agrandit avec le texte ; Entrée envoie, Maj + Entrée passe à la ligne ;
  - boutons emoji (emoji-mart) et « Partager un projet » ;
  - le bouton **👍** envoie un « J'aime » rapide, d'où l'aperçu « Vous : 👍 » dans la liste ;
  - le bouton Envoyer s'active dès qu'il y a du texte.

### 7.3 La page complète `/messagerie`
- Deux volets, comme sur LinkedIn : la liste à gauche (mêmes filtres et même recherche), la conversation à droite, en grand.
- C'est la vue utilisée sur mobile.

### 7.4 Technique
- **Messages en temps réel** : abonnement Supabase Realtime aux insertions dans `messages`, filtrées sur les conversations du membre (la RLS s'applique).
- **Présence** : canal Supabase Presence, et `vu_en_ligne_at` mis à jour toutes les 60 secondes tant que l'onglet est actif. On respecte `afficher_en_ligne`.
- **« écrit… »** : Broadcast sur le canal de la conversation, sans rien enregistrer.
- **Lu et non lu** : `participants.dernier_lu_at`. Les compteurs de non lus alimentent la pastille de la barre du haut.
- **Envoi optimiste** : le message s'affiche tout de suite et passe en erreur, avec « Réessayer », si l'envoi échoue.
- **Notification par e-mail** (par la file de tâches) : seulement pour le premier message non lu d'une conversation, et seulement si le destinataire n'est pas en ligne. Au plus un e-mail par conversation et par heure.

---

## 8. Ordre d'affichage des talents (règles fixes)

1. **Qui apparaît** : les membres `en_recherche`, avec `visible_recruteurs` et sans `profil_masque`, qui correspondent à **tous** les filtres.
2. **« Plus récents »** (par défaut) : `derniere_activite_at` décroissant, puis la date d'inscription.
3. **« Plus recommandés »** : le nombre de recommandations **affichées** venant de pros vérifiés, puis `derniere_activite_at`, puis la date d'inscription.
4. Chaque carte affiche les éléments du tri. La page `/comment-ca-marche` reprend ces règles mot pour mot.
5. La règle existe en SQL et en TypeScript pur, avec des tests qui vérifient que les deux donnent le même ordre, et qu'il est stable.

---

## 9. E-mails et notifications (par la file de tâches)

- Un trigger crée la notification dans l'app et, si les préférences le permettent, une tâche `email`. Le worker l'envoie par SMTP Gmail, dans la limite de `EMAIL_DAILY_LIMIT`, et retente en cas d'échec.
- **Gabarit commun** (React Email) : « [Nom] », une phrase, un bouton, et « Gérer mes e-mails ».
- **Événements** :
  - nouveau conseil ;
  - réponse à un commentaire ;
  - recommandation et demande de transmission ;
  - échange ;
  - message non lu (règle de la section 7.4) ;
  - preuve validée ;
  - invitation d'un pro ;
  - résumé quotidien des pros abonnés ;
  - prévenance d'inactivité.
- La fiche récapitulative n'est envoyée au pro **qu'après l'accord du junior**.
- Les e-mails de connexion passent par Supabase Auth, avec le même SMTP Gmail.

---

## 10. Automatisations (le système tourne tout seul)

Documente tout dans `docs/automatisations.md`, avec un schéma Mermaid.

**A. File de tâches et worker.**
- La table `taches` accueille tout l'arrière-plan. Chaque type de tâche a un gestionnaire dans `lib/taches/`.
- `/api/worker`, protégé par `WORKER_SECRET` :
  - prend 10 tâches à la fois ;
  - en cas d'échec, retente après 1, 5, 15, 60 puis 240 minutes ;
  - après 5 échecs, passe la tâche en `echec` et envoie un e-mail d'alerte à `CONTACT_EMAIL`.
- `cle_unicite` évite les doublons.

**B. Triggers.**

| Événement | Tâches créées |
|---|---|
| Nouveau commentaire | notification + e-mail, et mise à jour de `premier_conseil_at` |
| Nouvelle porte, ou réponse du junior | notification + e-mail ; fiche envoyée au pro après accord |
| Nouveau message | e-mail seulement selon la règle de la section 7.4 |
| Nouveau signalement | alerte e-mail à l'équipe |
| Preuve validée | statut `en_alternance` + notification |
| Nouvelle invitation | e-mail d'invitation |

**C. Supabase Cron** (heures en UTC, créées par migration, avec les secrets dans Vault) :

| Planification | Action |
|---|---|
| `* * * * *` | appelle `/api/worker` ; ça garde aussi le projet actif |
| `0 17 * * *` | résumé quotidien des pros abonnés (18 h à Paris en hiver) |
| `0 6 * * *` | e-mail à l'équipe avec les chiffres du RAT (`stats_rat()`) |
| `0 9 * * *` | e-mail à l'équipe avec la liste des projets sans conseil depuis 48 h, pour relancer des pros à la main |
| `0 3 * * *` | purge selon les durées de conservation, et prévenances d'inactivité |

**D. GitHub Actions.**

| Workflow | Déclencheur | Ce qu'il fait |
|---|---|---|
| `ci.yml` | chaque push | lint, typecheck, Vitest, `supabase start` + `supabase test db`, build, détection de secrets |
| `migrations.yml` | push sur `main` | `supabase db push` vers la production, après la CI |
| `smoke.yml` | déploiement Vercel réussi | Playwright : parcours du RAT et messagerie contre l'URL déployée |
| `sauvegarde.yml` | chaque dimanche | `supabase db dump`, chiffrement avec `openssl` et `BACKUP_ENCRYPTION_KEY`, artefact privé conservé 56 jours |
| `surveillance.yml` | chaque jour | appelle `/api/ops/sante` ; échoue en cas de problème, ce qui déclenche l'e-mail automatique de GitHub |
| Dependabot | chaque semaine | met à jour les dépendances |

---

## 11. Documents à produire

- **`README.md`** :
  - installation ;
  - variables d'environnement ;
  - architecture ;
  - automatisations ;
  - déploiement et restauration d'une sauvegarde ;
  - limites des offres gratuites ;
  - une section « Ce qui a été fait avec l'IA » : le code a été produit par des agents Claude Code à partir de ce cadrage, audité automatiquement, puis relu par le CTO.
- **Fichiers de travail** : `CLAUDE.md`, `DECISIONS.md`, `docs/PROMPT_V1.md`, `docs/interface.md`, `docs/automatisations.md`, `docs/rgpd/registre.md`, `docs/rgpd/aipd-pre-analyse.md`.
- **Pages légales** : `/comment-ca-marche`, `/regles`, `/confidentialite`, `/mentions-legales`, chacune terminée par « Document de travail, à faire valider par un juriste avant un lancement commercial. »
- **`RAPPORT_FINAL.md`** : URL, comptes de démo, ce qui est fait et testé, résultats de l'audit, limites, 5 prochaines actions.

---

## 12. Mise en place et déploiement (automatique, agent `ops`)

Utilise les connexions déjà présentes (GitHub, Supabase, Vercel), par MCP ou par CLI. **Ne montre jamais un secret, n'en commite jamais** : un script transfère les secrets de `.env.local` vers Vercel, GitHub et Supabase Vault.

1. **Dépôt** : `porte-v1`, privé, `.gitignore` qui exclut `.env*` sauf `.env.example`. La branche `main` est protégée par la CI.
2. **Supabase** :
   - projet en région UE ;
   - migrations, buckets ;
   - Realtime sur `messages`, `reactions_messages`, `notifications` et `participants` ;
   - `pg_cron`, `pg_net` et Vault ;
   - Auth : URL de redirection, gabarits d'e-mails en français, SMTP Gmail ;
   - conseillers de sécurité sans alerte.
3. **Vercel** : lié au dépôt, variables envoyées, déploiement automatique.
4. **GitHub Actions** : secrets et workflows.
5. **Données de démo** : `supabase/seed.sql` contient :
   - 1 école, 12 juniors et 5 pros vérifiés ;
   - 20 projets pointant vers de vrais dépôts publics open source ;
   - des commentaires, des republications, 3 recommandations et 1 échange ;
   - **8 conversations réalistes** (avec des 👍, un post envoyé, une proposition d'échange), pour que la messagerie ressemble tout de suite à celle de LinkedIn.

   Tout est marqué `demo = true`, et `npm run demo:purge` le supprime.
6. **Vérification finale** :
   - `smoke.yml` est vert contre la production ;
   - le worker a traité une tâche ;
   - un e-mail de test est arrivé sur `CONTACT_EMAIL` ;
   - une sauvegarde chiffrée a été produite puis restaurée une fois sur la base locale de la CI.

---

## 13. Plan de construction

Chaque étape correspond à une migration, au code, aux tests, à l'audit, puis à un commit et un push sur `main`. Elle n'est validée que si `testeur` est au vert et que `auditeur` dit « OK ».

| Étape | Contenu | Test pour valider l'étape |
|---|---|---|
| 0 | Agents, réglages et hook, dépôt, Next.js + Tailwind + shadcn + Framer Motion, Supabase UE, Vercel, `ci.yml`, `docs/interface.md`, barre du haut et mise en page LinkedIn vide, **premier déploiement** | L'accueil est en ligne, la CI est verte, le hook bloque un faux secret |
| 1 | Auth par lien magique, `profils` + RLS, inscription en 3 écrans | Junior et pro inscrits ; pgTAP « A ne modifie pas B » ; `pro_verifie` protégé |
| 2 | File de tâches, worker, Cron chaque minute, envoi SMTP, alertes e-mail, `/api/ops/sante` | Une tâche est traitée en moins de 2 minutes ; un échec est retenté puis alerté ; deux workers ne prennent jamais la même tâche |
| 3 | `projets`, composeur « Commencer un post », carte de post, carte GitHub, page projet | Post publié et visible déconnecté ; une URL GitHub invalide est refusée |
| 4 | Likes, commentaires avec réponses, badge Pro, notifications et e-mail, Signaler | Le junior est prévenu ; une réponse de troisième niveau est refusée |
| 5 | **Portes** : Recommander, Proposer un échange, `/demandes`, consentements, fiche envoyée après accord | **Parcours du RAT de bout en bout dans Playwright** ; refus pour un pro qui n'a pas commenté ; aucune fiche avant l'accord |
| 6 | **Messagerie** : panneau ancré, fenêtres multiples, bulles, page `/messagerie`, temps réel, présence, « écrit… », « Vu », réactions, 👍, partage de post, recherche, filtres, archive, sourdine, blocage | Deux navigateurs discutent en direct ; la présence et « écrit… » s'affichent ; les non lus sont justes ; un junior ne peut pas écrire en premier à un pro inconnu ; un membre bloqué ne peut plus écrire ; l'aperçu « Vous : 👍 » est correct |
| 7 | Profil complet façon LinkedIn (sections, onglets, expériences, formation, « Ouvert à ») | Rendu conforme à `docs/interface.md` ; CV invisible déconnecté |
| 8 | Fil sur 3 colonnes, abonnements, republications, Envoyer, page Réseau, suggestions | Ordre chronologique ; une republication apparaît chez les abonnés ; un profil masqué n'apparaît pas |
| 9 | Talents (filtres, deux tris, aperçu à droite), `/comment-ca-marche` | Tests d'égalité SQL/TS ; un junior non visible n'apparaît jamais |
| 10 | Page Notifications avec onglets, pastilles, préférences ; planifications (résumé, chiffres du RAT, relance, purge) | Chaque planification produit le bon effet sur des données datées artificiellement ; `cron.job` contient les 5 tâches |
| 11 | Espace école et preuves ; invitations de pros | L'école A ne voit rien de l'école B ; une invitation crée un pro vérifié prérempli |
| 12 | Version mobile (barre d'onglets en bas), animations, états vides, squelettes, `prefers-reduced-motion` | Playwright en 390 px ; Lighthouse ≥ 90 en accessibilité |
| 13 | Recherche, réglages (export, suppression), pages légales, documents RGPD, données de démo, workflows GitHub restants | Suppression complète ; export complet ; sauvegarde restaurée |
| 14 | **Production** : audit complet, Lighthouse ≥ 90 (accessibilité et performance) sur Accueil, Profil et Messagerie, vérification finale, `RAPPORT_FINAL.md` | Tout est vert. Sinon, correction et relance, jusqu'à 3 fois |

À chaque étape, tu écris 2 lignes dans la conversation (fait, testé), et tu continues sans attendre.

---

## 14. Hors V1 (liste « Plus tard », à ne pas construire)

- **Tout usage de l'IA dans l'app.**
- Paiement et abonnements, offres d'emploi.
- Mise en relation automatique, scores de candidats.
- Classement des écoles, pages entreprise complètes, groupes, événements.
- Stories, vidéos, appels audio ou vidéo, notes vocales, pièces jointes dans la messagerie (on partage des liens).
- Connexion avec GitHub ou Google.
- Application mobile native, mode sombre, traductions, écran d'administration.
- Boost payant et prime aux recommandeurs : **interdits**, pas seulement reportés.

---

## 15. Définition de « terminé »

- L'URL de production fonctionne. Le parcours du RAT et la messagerie passent dans Playwright contre la production.
- Un utilisateur de LinkedIn retrouve chaque élément au même endroit (vérifié par `auditeur` à partir de `docs/interface.md`).
- La CI, pgTAP, Vitest et Playwright sont au vert. Les conseillers Supabase ne remontent aucune alerte. L'audit dit « OK ».
- Le worker et les 5 planifications tournent. Une sauvegarde chiffrée existe et a été restaurée.
- Aucun secret dans l'historique Git. Coût mensuel : **0 €**.
- `README.md`, `DECISIONS.md`, `RAPPORT_FINAL.md` et les documents RGPD sont à jour.
- La démo du jour 5 est un motion design réalisé par Maxim : tu fournis seulement des données de démo propres et un parcours stable.

---

## Pour commencer

Réponds d'abord avec :
1. ta compréhension du projet en 5 lignes ;
2. le résultat de ta vérification des accès GitHub, Supabase et Vercel ;
3. la demande pour le mot de passe d'application Gmail (section 0.3).

Dès que j'écris « c'est prêt », tu lances l'étape 0 et tu enchaînes jusqu'à l'étape 14 sans t'arrêter.
