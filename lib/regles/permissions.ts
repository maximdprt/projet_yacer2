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
 * Miroir de `peut_ecrire(a, b)` : a peut-il écrire EN PREMIER à b ?
 *  - jamais à soi-même, jamais si la conversation entre eux est bloquée ;
 *  - un membre en poste peut écrire à un junior « Visible et joignable par les recruteurs » (non masqué) ;
 *  - n'importe qui peut écrire à un membre qui a interagi avec lui (commentaire, like, porte) ;
 *  - une conversation déjà ouverte permet toujours de répondre.
 */
export function peutEcrireEnPremier(params: {
  a: { id: string; statut: Statut };
  b: { id: string; statut: Statut; visible_recruteurs: boolean; profil_masque: boolean };
  bAInteragiAvecA: boolean;
  conversationExistante: boolean;
  bloquee: boolean;
}): boolean {
  const { a, b, bAInteragiAvecA, conversationExistante, bloquee } = params;
  if (a.id === b.id || bloquee) return false;
  const recruteurVersJuniorVisible =
    a.statut === "en_poste" && b.statut !== "en_poste" && b.visible_recruteurs && !b.profil_masque;
  return recruteurVersJuniorVisible || bAInteragiAvecA || conversationExistante;
}
