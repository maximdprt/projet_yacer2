"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

const schemaId = z.string().uuid();

/** Marque une notification comme lue (RLS : uniquement les miennes). */
export async function marquerNotificationLue(id: string): Promise<ResultatAction> {
  const parse = schemaId.safeParse(id);
  if (!parse.success) return { ok: false, erreur: "Notification invalide." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("notifications").update({ lu: true }).eq("id", parse.data);
  if (error) return { ok: false, erreur: "Action impossible pour le moment." };
  revalidatePath("/notifications");
  return { ok: true };
}

/** « Tout marquer comme lu ». */
export async function toutMarquerLu(): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase
    .from("notifications")
    .update({ lu: true })
    .eq("profil_id", auth.user.id)
    .eq("lu", false);
  if (error) return { ok: false, erreur: "Action impossible pour le moment." };
  revalidatePath("/notifications");
  return { ok: true };
}

/**
 * L'élève accepte (ou non) que son alternance validée soit annoncée dans le fil.
 * Le choix est enregistré dans `consentements` par la fonction SQL.
 */
export async function repondreAnnonce(preuveId: string, accepte: boolean): Promise<ResultatAction> {
  const parse = schemaId.safeParse(preuveId);
  if (!parse.success) return { ok: false, erreur: "Preuve invalide." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("repondre_annonce", { p_preuve: parse.data, p_accepte: accepte });
  if (error) return { ok: false, erreur: "Impossible d'enregistrer ton choix pour le moment." };
  revalidatePath("/notifications");
  revalidatePath("/fil");
  return { ok: true, message: accepte ? "Ton alternance sera annoncée dans le fil." : "Ton alternance ne sera pas annoncée." };
}
