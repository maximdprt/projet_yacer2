// Listes fermées utilisées dans les formulaires et les filtres.
// Filtres PROFESSIONNELS uniquement (non-discrimination, L1132-1).

export const DOMAINES = [
  { valeur: "front-end", libelle: "Front-end" },
  { valeur: "back-end", libelle: "Back-end" },
  { valeur: "full-stack", libelle: "Full-stack" },
  { valeur: "mobile", libelle: "Mobile" },
  { valeur: "data", libelle: "Data" },
  { valeur: "ia", libelle: "IA / machine learning" },
  { valeur: "devops", libelle: "DevOps / cloud" },
  { valeur: "cybersecurite", libelle: "Cybersécurité" },
  { valeur: "embarque", libelle: "Embarqué / IoT" },
  { valeur: "jeu-video", libelle: "Jeu vidéo" },
  { valeur: "design-produit", libelle: "Design produit" },
] as const;

export const CONTRATS = [
  { valeur: "alternance", libelle: "Alternance" },
  { valeur: "stage", libelle: "Stage" },
  { valeur: "cdi", libelle: "CDI" },
  { valeur: "cdd", libelle: "CDD" },
] as const;

export const TYPES_EXPERIENCE = [
  { valeur: "alternance", libelle: "Alternance" },
  { valeur: "stage", libelle: "Stage" },
  { valeur: "cdi", libelle: "CDI" },
  { valeur: "cdd", libelle: "CDD" },
  { valeur: "freelance", libelle: "Freelance" },
  { valeur: "projet_associatif", libelle: "Projet associatif" },
  { valeur: "hackathon", libelle: "Hackathon" },
  { valeur: "autre", libelle: "Autre" },
] as const;

export const LIBELLES_STATUT = {
  en_recherche: "En recherche d'alternance",
  en_alternance: "En alternance",
  en_poste: "En poste",
} as const;

export const LIBELLES_CONSTRUIT_AVEC = {
  sans_ia: "Sans IA",
  avec_ia: "Construit avec l'IA",
  les_deux: "En partie avec l'IA",
} as const;

export const COULEURS_BANNIERE = ["violet", "corail", "vert", "ambre", "rose"] as const;

/** Taille de page du fil (pagination de 10 en 10). */
export const TAILLE_PAGE_FIL = 10;

/** Délais de nouvelle tentative du worker, en minutes (1, 5, 15, 60, 240). */
export const DELAIS_TENTATIVES_MIN = [1, 5, 15, 60, 240] as const;
export const MAX_TENTATIVES = 5;
