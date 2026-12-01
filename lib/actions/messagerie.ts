"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

/** Ouvre (ou retrouve) la conversation avec un membre. Tout le monde peut écrire à tout le monde, sauf blocage. */
export async function ouvrirConversation(autreId: string): Promise<ResultatAction<{ id: string }>> {
  if (!z.uuid().safeParse(autreId).success) return { ok: false, erreur: "Membre invalide." };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("ouvrir_conversation", { autre_id: autreId });
  if (error || !data) return { ok: false, erreur: error?.message.includes("écrire") ? "Vous ne pouvez pas écrire à ce membre." : "Conversation impossible." };
  return { ok: true, donnees: { id: data as string } };
}

const schemaMessage = z.object({
  conversationId: z.uuid(),
  contenu: z.string().max(3000).default(""),
  type: z.enum(["texte", "offre", "post", "profil"]).default("texte"),
  refId: z.uuid().nullable().optional(),
});

/** Envoie un message (texte ou carte partagée : offre, projet, profil). */
export async function envoyerMessage(entree: z.input<typeof schemaMessage>): Promise<ResultatAction<{ id: string; created_at: string }>> {
  const d = schemaMessage.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  if (d.data.type === "texte" && !d.data.contenu.trim()) return { ok: false, erreur: "Message vide." };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: d.data.conversationId, auteur_id: u.user.id, contenu: d.data.contenu.trim(), type: d.data.type, ref_id: d.data.refId ?? null })
    .select("id, created_at")
    .single();
  if (error) return { ok: false, erreur: "Message non envoyé (conversation bloquée ?)." };
  return { ok: true, donnees: data };
}

/** Marque la conversation comme lue (« vu » chez l'autre). */
export async function marquerLu(conversationId: string): Promise<void> {
  if (!z.uuid().safeParse(conversationId).success) return;
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  await supabase.from("participants").update({ dernier_lu_at: new Date().toISOString() }).eq("conversation_id", conversationId).eq("profil_id", u.user.id);
}

/** Bloque ou débloque une conversation (menu « … »). */
export async function bloquerConversation(conversationId: string, bloquer: boolean): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user || !z.uuid().safeParse(conversationId).success) return { ok: false, erreur: "Action impossible." };
  const { error } = await supabase.from("participants").update({ bloque: bloquer }).eq("conversation_id", conversationId).eq("profil_id", u.user.id);
  if (error) return { ok: false, erreur: "Action impossible." };
  revalidatePath("/messages");
  return { ok: true };
}

/** Supprime un de mes messages (le texte est effacé pour les deux). */
export async function supprimerMessage(id: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  if (!z.uuid().safeParse(id).success) return { ok: false, erreur: "Action impossible." };
  const { error } = await supabase.from("messages").update({ supprime: true }).eq("id", id);
  return error ? { ok: false, erreur: "Suppression impossible." } : { ok: true };
}
