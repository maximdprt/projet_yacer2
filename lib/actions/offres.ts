"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

async function moiConnecte() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, moiId: data.user?.id ?? null };
}

const schemaCandidature = z.object({
  offreId: z.uuid("Offre invalide."),
  message: z.string().trim().max(500, "Le message fait 500 caractères maximum.").default(""),
});

/**
 * Postuler à une offre (section 5.6) : le profil Sezam (CV, GitHub, projets) est transmis
 * aux recruteurs de l'entreprise, avec un message facultatif. Le statut part à « Envoyée ».
 */
export async function postuler(entree: z.input<typeof schemaCandidature>): Promise<ResultatAction<{ id: string }>> {
  const d = schemaCandidature.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour postuler." };
  const { data, error } = await supabase
    .from("candidatures")
    .insert({ offre_id: d.data.offreId, membre_id: moiId, message: d.data.message || null })
    .select("id")
    .single();
  if (error) {
    // 23505 : contrainte d'unicité (offre_id, membre_id)
    if (error.code === "23505") return { ok: false, erreur: "Tu as déjà postulé à cette offre." };
    return { ok: false, erreur: "Candidature non envoyée : l'offre n'est peut-être plus ouverte." };
  }
  revalidatePath("/opportunites");
  return { ok: true, donnees: { id: data.id }, message: "Candidature envoyée !" };
}

/** Enregistre une offre (marque-page) ou la retire des offres enregistrées. */
export async function basculerOffreEnregistree(offreId: string, enregistrer: boolean): Promise<ResultatAction> {
  if (!z.uuid().safeParse(offreId).success) return { ok: false, erreur: "Offre invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour enregistrer une offre." };
  const { error } = enregistrer
    ? await supabase.from("offres_enregistrees").upsert({ membre_id: moiId, offre_id: offreId }, { onConflict: "membre_id,offre_id", ignoreDuplicates: true })
    : await supabase.from("offres_enregistrees").delete().eq("membre_id", moiId).eq("offre_id", offreId);
  if (error) return { ok: false, erreur: "Action impossible." };
  revalidatePath("/opportunites");
  return { ok: true, message: enregistrer ? "Offre enregistrée" : "Offre retirée des enregistrées" };
}
