// Ordre d'affichage des talents : RÈGLES FIXES, sans IA (section 8 du cadrage).
// Miroir exact de la fonction SQL `talents()` (supabase/migrations/..._etape09_talents.sql).
// Fonctions pures : testables, et un test doit vérifier que SQL et TypeScript
// donnent le même ordre, et que cet ordre est stable.
//
// 1. « Plus récents » (par défaut) : dernière activité décroissante, puis date
//    d'inscription décroissante.
// 2. « Plus recommandés » : nombre de recommandations AFFICHÉES venant de pros
//    vérifiés (décroissant), puis dernière activité, puis date d'inscription.
// Départage final (stabilité) : identifiant croissant.

import type { TriTalents } from "@/lib/types";

/** Les seuls champs utilisés par le tri. */
export type ElementTri = {
  id: string;
  derniere_activite_at: string;
  created_at: string;
  nb_recommandations: number;
};

/** Comparaison décroissante de deux dates ISO. */
function dateDecroissante(a: string, b: string) {
  return new Date(b).getTime() - new Date(a).getTime();
}

/**
 * Comparaison croissante de deux uuid. Les uuid en minuscules se comparent comme
 * les octets en PostgreSQL : l'ordre est identique à `order by id asc`.
 */
function idCroissant(a: string, b: string) {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Renvoie la fonction de comparaison correspondant au tri choisi. */
export function comparerTalents(tri: TriTalents) {
  return (a: ElementTri, b: ElementTri): number => {
    if (tri === "recommandes") {
      const parRecos = b.nb_recommandations - a.nb_recommandations;
      if (parRecos !== 0) return parRecos;
    }
    return (
      dateDecroissante(a.derniere_activite_at, b.derniere_activite_at) ||
      dateDecroissante(a.created_at, b.created_at) ||
      idCroissant(a.id, b.id)
    );
  };
}

/** Trie une liste (copie, sans modifier l'original). */
export function ordonnerTalents<T extends ElementTri>(liste: readonly T[], tri: TriTalents): T[] {
  return [...liste].sort(comparerTalents(tri));
}

/** Texte des règles, repris mot pour mot sur /comment-ca-marche et la page Talents. */
export const REGLES_TALENTS = {
  qui: "Apparaissent uniquement les membres en recherche d'alternance qui ont activé « Visible et joignable par les recruteurs », dont le profil n'est pas masqué, et qui correspondent à tous les filtres choisis (domaine, contrat, ville, disponibilité, stack).",
  recents: "« Plus récents » (par défaut) : dernière activité, de la plus récente à la plus ancienne, puis date d'inscription.",
  recommandes:
    "« Plus recommandés » : nombre de recommandations affichées venant de pros vérifiés (du plus grand au plus petit), puis dernière activité, puis date d'inscription.",
  sansIA: "Aucune IA, aucune note : ces règles sont écrites dans le code et le recruteur décide seul.",
} as const;
