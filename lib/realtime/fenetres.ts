"use client";
import { useSyncExternalStore } from "react";

/**
 * Fenêtres de discussion ancrées (comme LinkedIn) :
 * - jusqu'à 3 fenêtres côte à côte, à gauche du panneau « Messagerie » ;
 * - au-delà, les plus anciennes deviennent des bulles d'avatar empilées ;
 * - « nouveau » est l'identifiant réservé de la fenêtre « Nouveau message ».
 * Petit magasin global lu avec useSyncExternalStore (aucune dépendance).
 */

export const FENETRE_NOUVEAU = "nouveau";
const MAX_FENETRES = 3;

export type Fenetre = { id: string; reduite: boolean };
export type EtatFenetres = { fenetres: Fenetre[]; bulles: string[] };

let etat: EtatFenetres = { fenetres: [], bulles: [] };
const abonnes = new Set<() => void>();

function changer(nouvel: EtatFenetres) {
  etat = nouvel;
  abonnes.forEach((f) => f());
}

function sAbonner(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

const ETAT_VIDE: EtatFenetres = { fenetres: [], bulles: [] };

/** Hook : fenêtres ouvertes et bulles. */
export function useFenetres(): EtatFenetres {
  return useSyncExternalStore(sAbonner, () => etat, () => ETAT_VIDE);
}

/** Ouvre (ou ramène au premier plan et déplie) une fenêtre. */
export function ouvrirFenetre(id: string) {
  const fenetres = etat.fenetres.filter((f) => f.id !== id);
  const bulles = etat.bulles.filter((b) => b !== id);
  // La plus récente est en tête (affichée la plus proche du panneau).
  fenetres.unshift({ id, reduite: false });
  while (fenetres.length > MAX_FENETRES) {
    const plusAncienne = fenetres.pop()!;
    bulles.unshift(plusAncienne.id);
  }
  changer({ fenetres, bulles });
}

/** Ferme une fenêtre (ou une bulle). */
export function fermerFenetre(id: string) {
  changer({
    fenetres: etat.fenetres.filter((f) => f.id !== id),
    bulles: etat.bulles.filter((b) => b !== id),
  });
}

/** Réduit (ou déplie) une fenêtre : seul son en-tête reste visible. */
export function reduireFenetre(id: string) {
  changer({
    ...etat,
    fenetres: etat.fenetres.map((f) => (f.id === id ? { ...f, reduite: !f.reduite } : f)),
  });
}

/** Remplace une fenêtre par une autre (ex. « Nouveau message » → la conversation choisie). */
export function remplacerFenetre(ancien: string, nouveau: string) {
  fermerFenetre(ancien);
  ouvrirFenetre(nouveau);
}
