// Types partagés de Sezam (miroir des tables Supabase, section 9 du cadrage).

/** Retour standard d'une Server Action. */
export type ResultatAction<T = undefined> = { ok: true; donnees?: T; message?: string } | { ok: false; erreur: string };

export type TypeCompte = "membre" | "entreprise_admin" | "ecole_admin";
export type Contrat = "alternance" | "stage" | "cdi";
export type ModeTravail = "site" | "hybride" | "teletravail";
export type StatutCandidature = "envoyee" | "vue" | "discussion" | "entretien" | "retenue" | "non_retenue";

/** Colonnes publiques d'un profil (jamais « * » : vu_en_ligne_at, cv_chemin… sont privés). */
export const COLONNES_PROFIL =
  "id, type, statut, pseudo, prenom, nom, accroche, titre, avatar_url, ecole_id, formation, eleve_verifie, entreprise_id, " +
  "commune_insee, commune_nom, code_postal, departement, region, lat, lng, mobilite_km, regions_acceptees, teletravail_ok, " +
  "recherche_contrats, rythme, disponibilite, secteurs, competences, github_pseudo, portfolio_url, cv_url, visible_recruteurs, " +
  "afficher_en_ligne, lecture_auto, nb_recos, recos_par_secteur, etoile, demo, created_at";

/** Colonnes suffisantes pour afficher un auteur (avatar, nom, badges). */
export const COLONNES_AUTEUR = "id, pseudo, prenom, nom, avatar_url, titre, statut, eleve_verifie, etoile, entreprise_id, nb_recos, commune_nom";

export type Profil = {
  id: string;
  type: TypeCompte;
  statut: "etudiant" | "pro";
  pseudo: string;
  prenom: string;
  nom: string;
  accroche: string | null;
  titre: string | null;
  avatar_url: string | null;
  ecole_id: string | null;
  formation: string | null;
  eleve_verifie: boolean;
  entreprise_id: string | null;
  commune_insee: string | null;
  commune_nom: string | null;
  code_postal: string | null;
  departement: string | null;
  region: string | null;
  lat: number | null;
  lng: number | null;
  mobilite_km: number;
  regions_acceptees: string[];
  teletravail_ok: boolean;
  recherche_contrats: Contrat[];
  rythme: string | null;
  disponibilite: string | null;
  secteurs: string[];
  competences: string[];
  github_pseudo: string | null;
  portfolio_url: string | null;
  cv_url: string | null;
  visible_recruteurs: boolean;
  afficher_en_ligne: boolean;
  lecture_auto: boolean;
  nb_recos: number;
  recos_par_secteur: Record<string, number>;
  etoile: boolean;
  demo: boolean;
  created_at: string;
};

export type Auteur = Pick<
  Profil,
  "id" | "pseudo" | "prenom" | "nom" | "avatar_url" | "titre" | "statut" | "eleve_verifie" | "etoile" | "entreprise_id" | "nb_recos" | "commune_nom"
>;

export type Media = {
  id: string;
  type: "image" | "video" | "gif";
  chemin: string;
  couverture: string | null;
  largeur: number | null;
  hauteur: number | null;
  duree: number | null;
};

/** Une ligne de la vue posts_details. */
export type PostDetail = {
  id: string;
  auteur_id: string;
  texte: string;
  github_url: string | null;
  secteur: string | null;
  hashtags: string[];
  visibilite: "public" | "abonnes";
  created_at: string;
  nb_jaime: number;
  nb_commentaires: number;
  nb_recos: number;
  moi_jaime: boolean;
  moi_recommande: boolean;
  moi_abonne: boolean;
  medias: Media[];
  auteur: {
    id: string;
    pseudo: string;
    prenom: string;
    nom: string;
    avatar_url: string | null;
    statut: "etudiant" | "pro";
    titre: string | null;
    eleve_verifie: boolean;
    etoile: boolean;
    commune_nom: string | null;
    ecole_nom: string | null;
    entreprise_nom: string | null;
  };
};

export type Secteur = { code: string; nom: string; voisins: string[]; ordre: number };

export type Commentaire = {
  id: string;
  post_id: string;
  auteur_id: string;
  parent_id: string | null;
  contenu: string;
  created_at: string;
  auteur: Auteur;
};

export type Offre = {
  id: string;
  entreprise_id: string;
  auteur_id: string | null;
  titre: string;
  type: Contrat;
  secteur: string | null;
  commune_insee: string | null;
  commune_nom: string | null;
  code_postal: string | null;
  departement: string | null;
  region: string | null;
  lat: number | null;
  lng: number | null;
  mode: ModeTravail;
  duree_mois: number | null;
  debut: string | null;
  niveau: string | null;
  description: string | null;
  technologies: string[];
  statut: "ouverte" | "pause" | "close";
  demo: boolean;
  created_at: string;
};

export type Entreprise = {
  id: string;
  slug: string;
  nom: string;
  logo_url: string | null;
  description: string | null;
  site: string | null;
  secteurs: string[];
  villes: string[];
  demo: boolean;
};

export type Ecole = {
  id: string;
  slug: string;
  nom: string;
  ville: string | null;
  logo_url: string | null;
  description: string | null;
  formations: string[];
  demo: boolean;
};

/** Commune renvoyée par geo.api.gouv.fr, telle qu'on l'enregistre. */
export type Commune = {
  commune_insee: string;
  commune_nom: string;
  code_postal: string;
  departement: string;
  region: string;
  lat: number;
  lng: number;
};
