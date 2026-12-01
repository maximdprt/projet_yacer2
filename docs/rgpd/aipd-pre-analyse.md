# Pré-analyse d'impact (AIPD)

Objet : déterminer si une analyse d'impact relative à la protection des données (art. 35 RGPD) est nécessaire
pour la V1, et lister les risques et mesures déjà en place.

## 1. Description du traitement

Réseau professionnel réservé à la tech : des juniors publient des projets (liens GitHub), des pros les relisent,
commentent, et peuvent recommander le junior ou lui proposer un échange. Les recruteurs (membres en poste qui
recrutent) consultent une liste de juniors volontaires. Les écoles suivent le placement de leurs élèves.

## 2. Critères de déclenchement (lignes directrices du CEPD)

| Critère | Présent ? | Commentaire |
|---|---|---|
| Évaluation ou notation, y compris profilage | **Non** | Aucune note, aucun score, aucun tri par IA. Tri des talents par règles fixes et publiques |
| Décision automatisée avec effet juridique | **Non** | Le recruteur décide seul (art. 22) |
| Surveillance systématique | Non | — |
| Données sensibles ou hautement personnelles | Limité | Pas de données sensibles demandées ; rappel sous chaque champ libre. Preuves de signature (contrat) : bucket privé, 12 mois |
| Traitement à grande échelle | Non (V1) | Test du RAT : quelques dizaines de membres |
| Croisement de données | Non | Les dépôts GitHub sont de simples liens : aucun contenu n'est lu ni stocké |
| Personnes vulnérables | **À surveiller** | Jeunes en recherche d'alternance, en situation de dépendance vis-à-vis des recruteurs |
| Usage innovant d'une technologie | Non | **Aucune IA dans l'app** ; présence en ligne désactivable |
| Traitement empêchant d'exercer un droit ou de bénéficier d'un service | Non | Gratuit, aucune sélection automatisée |

**Conclusion provisoire** : 1 critère est partiellement présent (personnes en situation de dépendance vis-à-vis
des recruteurs). L'AIPD complète n'est pas strictement requise pour la V1 de test, mais elle est **recommandée avant un
lancement à grande échelle** ou avant tout ajout de mise en relation automatique (hors V1, interdit par nos règles).

## 3. Risques et mesures

| Risque | Gravité | Mesures en place |
|---|---|---|
| Transmission d'un profil à une entreprise sans accord | Élevée | Aucun envoi au clic du pro ; consentement spécifique (destinataire, contenu, finalité) ; fiche envoyée après accord seulement ; retrait possible et enregistré ; table `consentements` en ajout seul |
| Discrimination à l'embauche | Élevée | Filtres professionnels uniquement ; aucune photo obligatoire ; règles d'ordre publiques (`/comment-ca-marche`) ; signalement |
| Évaluation ou tri automatisé des juniors | Élevée | Aucune IA dans l'app ; tris de la page Talents par règles fixes, publiées et testées (SQL = TypeScript) ; le recruteur décide seul |
| Fuite de données | Moyenne | RLS sur chaque table ; droits par colonne (CV, préférences) ; `service_role` côté serveur uniquement ; secrets hors du dépôt ; vérification des secrets avant commit |
| Présence en ligne et accusés de lecture (« Vu ») | Faible | « Afficher mon statut en ligne » désactivable ; « écrit… » jamais enregistré ; seuls les interlocuteurs voient la présence |
| Harcèlement en messagerie | Moyenne | Qui peut écrire en premier est restreint (`peut_ecrire`) ; Bloquer, Signaler ; limites anti-abus |
| Conservation excessive | Faible | Purge automatique quotidienne (règle 6) ; sauvegardes 8 semaines, chiffrées |
| Données vers des sous-traitants hors UE | Moyenne | Base en UE ; Vercel, Google, GitHub : DPA et clauses à vérifier |

## 4. Actions avant un lancement commercial

1. Faire valider ce document et le registre par un juriste ou le DPO de l'école partenaire.
2. Signer ou archiver les DPA des sous-traitants.
3. Réaliser l'AIPD complète si le nombre de membres dépasse le cadre du test.
4. Recueillir l'avis d'un panel de juniors sur la clarté des consentements.

---
Document de travail, à faire valider par un juriste avant un lancement commercial.
