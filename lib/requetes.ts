import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProjetAvecAuteur } from "@/lib/types";

/**
 * Colonnes d'auteur embarquées (uniquement des colonnes publiques de `profils`,
 * autorisées par les droits par colonne). À utiliser partout pour les cartes.
 */
export const SELECT_AUTEUR =
  "id, pseudo, prenom, nom, titre, statut, pro_verifie, recrute, poste, github_pseudo, entreprise:entreprises(nom)";

/** Sélection standard d'un projet pour la carte de post. */
export const SELECT_PROJET = `*, auteur:profils!projets_auteur_id_fkey(${SELECT_AUTEUR}), likes(count), commentaires(count), republications(count)`;

type LigneBrute = Record<string, unknown> & {
  likes?: { count: number }[];
  commentaires?: { count: number }[];
  republications?: { count: number }[];
};

/**
 * Transforme des lignes brutes (SELECT_PROJET) en ProjetAvecAuteur,
 * en ajoutant « aime » pour le membre connecté (une seule requête de plus).
 */
export async function completerProjets(
  supabase: SupabaseClient,
  lignes: LigneBrute[] | null,
  moiId: string | null,
): Promise<ProjetAvecAuteur[]> {
  if (!lignes || lignes.length === 0) return [];
  let aimes = new Set<string>();
  let enregistres = new Set<string>();
  let republies = new Set<string>();
  if (moiId) {
    const ids = lignes.map((l) => l.id as string);
    const [likes, enreg, repub] = await Promise.all([
      supabase.from("likes").select("projet_id").eq("profil_id", moiId).in("projet_id", ids),
      supabase.from("enregistrements").select("projet_id").eq("profil_id", moiId).in("projet_id", ids),
      supabase.from("republications").select("projet_id").eq("profil_id", moiId).in("projet_id", ids),
    ]);
    aimes = new Set((likes.data ?? []).map((l) => l.projet_id as string));
    enregistres = new Set((enreg.data ?? []).map((l) => l.projet_id as string));
    republies = new Set((repub.data ?? []).map((l) => l.projet_id as string));
  }
  return lignes.map((l) => {
    const { likes, commentaires, republications, ...reste } = l;
    return {
      ...(reste as unknown as ProjetAvecAuteur),
      nb_likes: likes?.[0]?.count ?? 0,
      nb_commentaires: commentaires?.[0]?.count ?? 0,
      nb_republications: republications?.[0]?.count ?? 0,
      aime: aimes.has(l.id as string),
      enregistre: enregistres.has(l.id as string),
      republie: republies.has(l.id as string),
    };
  });
}
