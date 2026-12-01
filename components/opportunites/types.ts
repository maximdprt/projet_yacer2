// Types et petites fonctions des écrans Opportunités (utilisables côté serveur et navigateur).
import type { Offre, StatutCandidature } from "@/lib/types";

/** Une offre avec son entreprise (jointure offres → entreprises). */
export type OffreCarte = Offre & {
  entreprise: { id: string; slug: string; nom: string; logo_url: string | null } | null;
};

/** Ce qui sera envoyé avec une candidature (récapitulatif du panneau « Postuler »). */
export type InfosCandidat = {
  id: string;
  prenom: string;
  nom: string;
  titre: string | null;
  avatar_url: string | null;
  pseudo: string;
  cv: boolean;
  github: string | null;
  nbProjets: number;
};

/** Une de mes candidatures (onglet Candidatures). */
export type MaCandidature = {
  id: string;
  statut: StatutCandidature;
  created_at: string;
  maj_at: string;
  message: string | null;
  offre: {
    id: string;
    titre: string;
    type: Offre["type"];
    commune_nom: string | null;
    mode: Offre["mode"];
    entreprise: { slug: string; nom: string; logo_url: string | null } | null;
  } | null;
};

/** Colonnes lues pour une carte d'offre. */
export const SELECT_OFFRE = "*, entreprise:entreprises(id, slug, nom, logo_url)";

/** Distance affichée : « < 1 km », « 12 km ». */
export function texteDistance(km: number | null | undefined): string | null {
  if (km === null || km === undefined || Number.isNaN(km)) return null;
  return km < 1 ? "< 1 km" : `${Math.round(km)} km`;
}
