# Registre des traitements par finalité

Responsable du traitement : l'équipe du projet (à compléter avec l'entité juridique avant tout lancement commercial).
Contact : `CONTACT_EMAIL`. Hébergement des données : Supabase, région UE. **Aucune IA dans l'app.**

Droits communs à toutes les finalités : accès, rectification, effacement, limitation, opposition, portabilité,
retrait du consentement quand il est la base légale, réclamation auprès de la CNIL. Export JSON et suppression du
compte en libre-service (`/reglages`), le reste par e-mail.

| # | Finalité | Données | Base légale | Destinataires | Durée de conservation | Droits / particularités |
|---|---|---|---|---|---|---|
| 1 | **Compte** | e-mail, prénom, nom, pseudo, titre, ville, statut, école, entreprise, poste, liens (GitHub, LinkedIn, portfolio, CV), dates d'acceptation des règles, dernière activité | Exécution du contrat (art. 6.1.b) | Équipe ; Supabase (hébergement, auth) ; Vercel | Durée du compte ; inactif 2 ans → prévenance, suppression 30 jours après | Export JSON, suppression en libre-service. Lien CV visible des seuls membres connectés |
| 2 | **Publication** | titre, texte, liens GitHub et démo, stack, « Ce que j'ai fait moi-même », « Ce que je veux faire relire », « Comment je l'ai construit » (déclaration neutre), onglet | Exécution du contrat | Public (portfolio) ; Supabase ; Vercel | Jusqu'à suppression du projet ou du compte | Aucun code ni fichier hébergé (T1) ; GitHub = liens seulement, aucun appel à l'API GitHub, rien du dépôt n'est stocké ; image d'aperçu chargée par le navigateur |
| 3 | **Interactions** | likes, commentaires (un niveau de réponse), republications, posts enregistrés (privés), abonnements ; **vues du profil : simple compteur par jour, sans l'identité des visiteurs** | Exécution du contrat | Membres et public (sauf enregistrés et vues : le membre seul) ; Supabase | Jusqu'à suppression par l'auteur ou du compte | Suggestions du Réseau par règles fixes et publiées (même école, mêmes projets commentés, même domaine) |
| 4 | **Recommandation et transmission** | texte (300 car.), poste visé, demande de transmission ; consentement : destinataire nommé, contenu, finalité, date, accord ou retrait | Consentement spécifique du junior (art. 6.1.a, 7) | Le pro recommandeur, pour l'équipe recrutement de son entreprise, **après accord seulement** ; Gmail (envoi de la fiche) | Recommandation : durée du compte. Consentements : table en ajout seul, conservés tant que le compte existe (preuve) | Aucun envoi au clic du pro. Retrait à tout moment depuis `/demandes`, enregistré. Pas d'export en masse |
| 5 | **Messagerie et présence en ligne** | messages (texte, 👍, post partagé, cartes d'échange et de recommandation), réactions emoji, participants, date de dernière lecture (« Vu »), archive, sourdine, blocage ; dernière présence en ligne (`vu_en_ligne_at`, mise à jour toutes les 60 s quand l'onglet est actif) ; l'indication « écrit… » n'est **jamais enregistrée** (Broadcast) | Exécution du contrat ; présence : intérêt légitime, **désactivable** (« Afficher mon statut en ligne », activé par défaut) | Participants ; Supabase (Realtime, Presence) ; Gmail (e-mail de message non lu) | Messages supprimés avec le compte de leur auteur | Qui peut écrire en premier : règle `peut_ecrire` ; Bloquer, Signaler ; e-mail seulement pour le premier message non lu si hors ligne, au plus 1/heure/conversation |
| 6 | **Visibilité recruteurs** | profil, recherche, disponibilité, compétences, domaines, nombre de recommandations affichées | Consentement (option « Visible et joignable par les recruteurs ») | Membres en poste ayant activé « Je recrute » | Tant que l'option est active | Réversible à tout moment ; « Profil masqué » ; tri par règles fixes, aucune IA (art. 22) |
| 7 | **École et preuves** | rattachement à l'école, PDF de la preuve de signature, entreprise, date de début, statut | Intérêt légitime de l'école (suivi du placement) ; annonce publique : consentement | Élève et administrateurs de son école ; Supabase Storage (bucket privé) | PDF supprimé automatiquement 12 mois après la décision | Annonce dans le fil seulement si l'élève l'accepte (consentement tracé) |
| 8 | **E-mails** | adresse e-mail, préférences, contenu de la notification ; e-mails à l'équipe (`CONTACT_EMAIL`) : chiffres du RAT, projets sans conseil, signalements (type et lien de la cible), alertes techniques | Exécution du contrat ; préférences réglables ; intérêt légitime (modération, suivi du RAT) | Google (SMTP Gmail) ; équipe | Tâches d'envoi : 12 mois après traitement | « Gérer mes e-mails » dans chaque message. Démo : aucun envoi |
| 9 | **Sauvegardes** | copie complète de la base | Intérêt légitime (continuité du service) | Équipe ; GitHub Actions (artefact privé) | 8 semaines | Chiffrées (`openssl` AES-256, `BACKUP_ENCRYPTION_KEY`) avant de quitter Supabase |

## Durées appliquées automatiquement (tâche `purge_conservation`, chaque nuit)

| Donnée | Durée |
|---|---|
| Compte inactif | 2 ans → prévenance ; suppression 30 jours plus tard |
| Preuve (PDF) | 12 mois après la décision |
| `signalements` traités, `taches` terminées | 12 mois |
| Notifications lues | 6 mois |
| Sauvegardes | 8 semaines (rétention des artefacts) |
| Messages | supprimés avec le compte |

## Sous-traitants

Supabase (UE), Vercel, Google (Gmail), GitHub (avatars et images d'aperçu chargés par le navigateur ; code et sauvegardes). Aucune IA, aucun service d'alerte tiers. À compléter avec les accords de traitement (DPA)
de chacun avant un lancement commercial.

---
Document de travail, à faire valider par un juriste avant un lancement commercial.
