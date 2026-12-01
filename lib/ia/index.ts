import "server-only";
import type { FournisseurIA } from "@/lib/ia/fournisseur";
import { FournisseurMistral } from "@/lib/ia/mistral";

/**
 * Choisit le fournisseur selon IA_FOURNISSEUR (défaut : mistral).
 * Pour ajouter un fournisseur : une classe qui implémente FournisseurIA, et un cas ici.
 */
export function obtenirFournisseurIA(): FournisseurIA {
  const nom = (process.env.IA_FOURNISSEUR || "mistral").toLowerCase();
  switch (nom) {
    case "mistral":
      return new FournisseurMistral();
    default:
      throw new Error(`Fournisseur IA inconnu : ${nom}`);
  }
}

export type { FournisseurIA, EntreeResume, SortieResume } from "@/lib/ia/fournisseur";
