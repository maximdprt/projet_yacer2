// Types partagés, alignés sur le schéma SQL (supabase/migrations/).
// Écrits à la main pour rester lisibles ; à régénérer plus tard avec
// `npx supabase gen types typescript` si besoin.

export type Statut = "en_recherche" | "en_alternance" | "en_poste";
export type ConstruitAvec = "sans_ia" | "avec_ia" | "les_deux";
export type ResumeStatut = "desactive" | "en_attente" | "ok" | "indisponible";
export type TypePorte = "recommandation" | "echange";
export type StatutPorte = "en_attente" | "acceptee" | "refusee";
export type CouleurBanniere = "violet" | "corail" | "vert" | "ambre" | "rose";
export type TriTalents = "recents" | "recommandes";

export type PrefsEmails = {
  conseil: boolean;
  reponse: boolean;
  porte: boolean;
  message: boolean;
  preuve: boolean;
};

/** Profil tel qu'exposé publiquement (vue profils_publics : ni cv_url, ni préférences). */
export type ProfilPublic = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  ville: string | null;
  banniere_couleur: CouleurBanniere;
  statut: Statut;
  pro_verifie: boolean;
  recrute: boolean;
  recherche_contrats: string[];
  domaines: string[];
  disponibilite: string | null;
  a_propos: string | null;
  competences: string[];
  github_pseudo: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  ecole_id: string | null;
  entreprise_id: string | null;
  poste: string | null;
  derniere_activite_at: string;
  demo: boolean;
  created_at: string;
};

/** Mon profil complet (rpc mon_profil). */
export type MonProfil = ProfilPublic & {
  cv_url: string | null;
  visible_recruteurs: boolean;
  profil_masque: boolean;
  digest_quotidien: boolean;
  prefs_emails: PrefsEmails;
  regles_acceptees_at: string | null;
  inactivite_prevenue_at: string | null;
};

/** Colonnes d'auteur embarquées dans les cartes (sélection PostgREST, cf. SELECT_AUTEUR). */
export type AuteurResume = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  statut: Statut;
  pro_verifie: boolean;
  recrute: boolean;
  poste: string | null;
  github_pseudo: string | null;
  entreprise: { nom: string } | null;
};

export type ResumeIA = {
  quoi: string;
  stack: string[];
  fait_par_l_etudiant: string;
  questions: string[];
};

export type Projet = {
  id: string;
  auteur_id: string;
  onglet_id: string | null;
  titre: string;
  texte: string;
  github_url: string;
  demo_url: string | null;
  stack: string[];
  fait_moi_meme: string | null;
  a_relire: string | null;
  construit_avec: ConstruitAvec;
  usage_ia: string | null;
  resume_active: boolean;
  resume_ia: ResumeIA | null;
  resume_statut: ResumeStatut;
  premier_conseil_at: string | null;
  demo: boolean;
  created_at: string;
  updated_at: string;
};

/** Projet + auteur + compteurs, pour la carte de post. */
export type ProjetAvecAuteur = Projet & {
  auteur: AuteurResume | null;
  nb_likes: number;
  nb_commentaires: number;
  /** Le membre connecté a-t-il liké ? */
  aime: boolean;
};

export type Commentaire = {
  id: string;
  projet_id: string;
  auteur_id: string;
  parent_id: string | null;
  contenu: string;
  created_at: string;
  auteur: AuteurResume | null;
};

export type Porte = {
  id: string;
  type: TypePorte;
  pro_id: string;
  junior_id: string;
  projet_id: string;
  message: string;
  lien_rdv: string | null;
  poste_vise: string | null;
  transmission_demandee: boolean;
  affichee: boolean;
  statut: StatutPorte;
  created_at: string;
  repondu_at: string | null;
};

export type Consentement = {
  id: string;
  profil_id: string;
  type: "transmission" | "regles" | "confidentialite" | "annonce_alternance";
  porte_id: string | null;
  destinataire: string | null;
  contenu: string;
  finalite: string | null;
  accorde: boolean;
  created_at: string;
};

export type Onglet = { id: string; profil_id: string; nom: string; ordre: number };

export type Experience = {
  id: string;
  profil_id: string;
  titre: string;
  organisation: string;
  type: string;
  debut: string;
  fin: string | null;
  stack: string[];
  description: string | null;
};

export type Notification = {
  id: string;
  profil_id: string;
  type: string;
  donnees: Record<string, unknown>;
  lu: boolean;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  auteur_id: string;
  contenu: string;
  porte_id: string | null;
  created_at: string;
  lu_at: string | null;
};

/** Ligne renvoyée par la fonction SQL talents(). */
export type Talent = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  ville: string | null;
  github_pseudo: string | null;
  ecole_nom: string | null;
  competences: string[];
  recherche_contrats: string[];
  domaines: string[];
  disponibilite: string | null;
  derniere_activite_at: string;
  created_at: string;
  nb_recommandations: number;
};

export type Preuve = {
  id: string;
  etudiant_id: string;
  ecole_id: string;
  entreprise_nom: string;
  date_debut: string;
  fichier_chemin: string | null;
  statut: "a_valider" | "validee" | "refusee";
  valide_par: string | null;
  valide_at: string | null;
  annonce_acceptee: boolean;
  created_at: string;
};

export type TypeTache =
  | "email"
  | "resume_ia"
  | "digest_pros"
  | "purge_conservation"
  | "alerte_equipe"
  | "stats_quotidiennes"
  | "relance_sans_conseil"
  | "prevenance_inactivite"
  | "test";

export type Tache = {
  id: string;
  type: TypeTache;
  donnees: Record<string, unknown>;
  statut: "a_faire" | "en_cours" | "faite" | "echec";
  tentatives: number;
  prochaine_tentative_at: string;
  derniere_erreur: string | null;
  cle_unicite: string | null;
  created_at: string;
  termine_at: string | null;
};

/** Résultat standard d'une Server Action. */
export type ResultatAction<T = undefined> =
  | { ok: true; donnees?: T; message?: string }
  | { ok: false; erreur: string };
