import "server-only";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Profil } from "@/lib/types";
import type { InfosCandidat } from "@/components/opportunites/types";

/**
 * Ce que le membre connecté a déjà fait sur les offres affichées : candidatures envoyées,
 * offres enregistrées, et le nombre de candidatures de chaque offre (un nombre, jamais les noms).
 */
export async function etatOffres(moiId: string | null, offreIds: string[]) {
  const supabase = await creerClientServeur();
  if (offreIds.length === 0) return { postulees: new Set<string>(), enregistrees: new Set<string>(), nombres: new Map<string, number>() as Map<string, number> | null };
  const [postulees, enregistrees, nombres] = await Promise.all([
    moiId ? supabase.from("candidatures").select("offre_id").eq("membre_id", moiId).in("offre_id", offreIds) : Promise.resolve({ data: [] }),
    moiId ? supabase.from("offres_enregistrees").select("offre_id").eq("membre_id", moiId).in("offre_id", offreIds) : Promise.resolve({ data: [] }),
    supabase.rpc("nb_candidatures", { p_offres: offreIds }),
  ]);
  return {
    postulees: new Set(((postulees.data as { offre_id: string }[] | null) ?? []).map((l) => l.offre_id)),
    enregistrees: new Set(((enregistrees.data as { offre_id: string }[] | null) ?? []).map((l) => l.offre_id)),
    // Si la fonction n'existe pas encore, on n'affiche simplement pas le nombre.
    nombres: nombres.error
      ? null
      : new Map(((nombres.data as { offre_id: string; nb: number }[] | null) ?? []).map((l) => [l.offre_id, l.nb])),
  };
}

/** Récapitulatif de ce qui part avec une candidature : profil, CV, GitHub, projets. */
export async function infosCandidat(moi: Profil | null): Promise<InfosCandidat | null> {
  if (!moi) return null;
  const supabase = await creerClientServeur();
  const [fichiersCv, projets] = await Promise.all([
    moi.cv_url ? Promise.resolve({ data: [] }) : supabase.storage.from("cv").list(moi.id, { limit: 1 }),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("auteur_id", moi.id),
  ]);
  return {
    id: moi.id,
    prenom: moi.prenom,
    nom: moi.nom,
    titre: moi.titre,
    avatar_url: moi.avatar_url,
    pseudo: moi.pseudo,
    cv: !!moi.cv_url || ((fichiersCv.data as unknown[] | null) ?? []).length > 0,
    github: moi.github_pseudo,
    nbProjets: projets.count ?? 0,
  };
}
