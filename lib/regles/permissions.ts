// Permissions : fonctions pures, miroir DOCUMENTÉ des fonctions SQL.
// La base reste la seule autorité (RLS + fonctions SECURITY DEFINER) ;
// ces fonctions servent à l'affichage (montrer ou non un bouton) et aux tests.

import type { Statut } from "@/lib/types";

type MembreMinimal = { id: string; statut: Statut; pro_verifie: boolean; recrute?: boolean };

/**
 * Miroir de `peut_ouvrir_porte(pro, projet)` :
 * un pro vérifié, en poste, qui a commenté CE projet et n'en est pas l'auteur.
 */
export function peutRecommander(
  pro: MembreMinimal | null,
  projet: { auteur_id: string },
  aCommente: boolean,
): boolean {
  return !!pro && pro.pro_verifie && pro.statut === "en_poste" && pro.id !== projet.auteur_id && aCommente;
}

/** Accès à la page Talents : membre en poste qui a activé « Je recrute » (miroir de `talents()`). */
export function peutVoirTalents(profil: { statut: Statut; recrute: boolean } | null): boolean {
  return !!profil && profil.statut === "en_poste" && profil.recrute;
}

/**
 * Miroir de `peut_ecrire(a, b)` : a peut-il écrire EN PREMIER à b ? (décision 22)
 *  - jamais à soi-même, jamais si l'un des deux a bloqué l'autre ;
 *  - un membre en poste peut écrire à un junior « Visible et joignable par les recruteurs » (non masqué) ;
 *  - un membre peut écrire à quelqu'un qui a interagi avec lui (commentaire sur ses projets, porte) ;
 *  - deux membres qui se suivent mutuellement peuvent s'écrire ;
 *  - une conversation déjà ouverte permet toujours de répondre.
 */
export function peutEcrireEnPremier(params: {
  a: { id: string; statut: Statut };
  b: { id: string; statut: Statut; visible_recruteurs: boolean; profil_masque: boolean };
  /** b a commenté un projet de a, ou a ouvert une porte vers a. */
  bAInteragiAvecA: boolean;
  aSuitB: boolean;
  bSuitA: boolean;
  conversationExistante: boolean;
  bloquee: boolean;
}): boolean {
  const { a, b, bAInteragiAvecA, aSuitB, bSuitA, conversationExistante, bloquee } = params;
  if (a.id === b.id || bloquee) return false;
  const recruteurVersJuniorVisible =
    a.statut === "en_poste" && b.statut !== "en_poste" && b.visible_recruteurs && !b.profil_masque;
  const abonnementReciproque = aSuitB && bSuitA;
  return recruteurVersJuniorVisible || bAInteragiAvecA || abonnementReciproque || conversationExistante;
}
