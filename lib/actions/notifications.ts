"use server";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

/** Marque mes notifications comme lues (toutes, ou seulement celles de la liste). La RLS limite aux miennes. */
export async function marquerNotificationsLues(ids?: string[]): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  let requete = supabase.from("notifications").update({ lu: true }).eq("profil_id", u.user.id).eq("lu", false);
  if (ids) {
    const valides = ids.filter((id) => z.uuid().safeParse(id).success);
    if (!valides.length) return { ok: true };
    requete = requete.in("id", valides);
  }
  const { error } = await requete;
  return error ? { ok: false, erreur: "Action impossible." } : { ok: true };
}

/** Retire une notification de ma liste. */
export async function supprimerNotification(id: string): Promise<ResultatAction> {
  if (!z.uuid().safeParse(id).success) return { ok: false, erreur: "Notification invalide." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("notifications").delete().eq("id", id);
  return error ? { ok: false, erreur: "Suppression impossible." } : { ok: true };
}
