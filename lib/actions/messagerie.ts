"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

// Contenu d'un message : texte brut, 1 à 2000 caractères (même règle qu'en base).
const schemaContenu = z.string().trim().min(1, "Le message est vide.").max(2000, "Message trop long (2000 caractères maximum).");
const schemaId = z.string().uuid();

/** Traduit les erreurs SQL connues en messages clairs pour le membre. */
function traduireErreur(message: string | undefined): string {
  const m = message ?? "";
  if (m.includes("Limite atteinte")) return m;
  if (m.includes("bloquée") || m.includes("row-level security")) return "Cette conversation est bloquée ou inaccessible.";
  if (m.includes("écrire en premier")) return "Tu ne peux pas écrire en premier à ce membre.";
  if (m.includes("Connexion requise")) return "Connecte-toi pour envoyer un message.";
  return "Impossible d'envoyer le message pour le moment.";
}

/**
 * Démarre (ou reprend) une conversation avec un premier message.
 * La règle « qui peut écrire à qui » est vérifiée en base (peut_ecrire).
 */
export async function demarrerConversation(destId: string, contenu: string): Promise<ResultatAction<string>> {
  const dest = schemaId.safeParse(destId);
  const texte = schemaContenu.safeParse(contenu);
  if (!dest.success) return { ok: false, erreur: "Destinataire invalide." };
  if (!texte.success) return { ok: false, erreur: texte.error.issues[0]?.message ?? "Message invalide." };

  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("demarrer_conversation", {
    p_dest: dest.data,
    p_contenu: texte.data,
  });
  if (error || !data) return { ok: false, erreur: traduireErreur(error?.message) };

  revalidatePath("/messages");
  return { ok: true, donnees: data as string };
}

/** Envoie un message dans une conversation déjà ouverte (RLS : participant et non bloquée). */
export async function envoyerMessage(conversationId: string, contenu: string): Promise<ResultatAction> {
  const conv = schemaId.safeParse(conversationId);
  const texte = schemaContenu.safeParse(contenu);
  if (!conv.success) return { ok: false, erreur: "Conversation invalide." };
  if (!texte.success) return { ok: false, erreur: texte.error.issues[0]?.message ?? "Message invalide." };

  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour envoyer un message." };

  const { error } = await supabase.from("messages").insert({
    conversation_id: conv.data,
    auteur_id: auth.user.id,
    contenu: texte.data,
  });
  if (error) return { ok: false, erreur: traduireErreur(error.message) };

  revalidatePath("/messages");
  return { ok: true };
}

/** Bloque (ou débloque) la conversation : modifie seulement MA ligne de participant. */
export async function changerBlocage(conversationId: string, bloque: boolean): Promise<ResultatAction> {
  const conv = schemaId.safeParse(conversationId);
  if (!conv.success) return { ok: false, erreur: "Conversation invalide." };

  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connexion requise." };

  const { error } = await supabase
    .from("participants")
    .update({ bloque })
    .eq("conversation_id", conv.data)
    .eq("profil_id", auth.user.id);
  if (error) return { ok: false, erreur: "Action impossible pour le moment." };

  revalidatePath(`/messages/${conv.data}`);
  revalidatePath("/messages");
  return { ok: true, message: bloque ? "Conversation bloquée." : "Conversation débloquée." };
}

export async function bloquer(conversationId: string) {
  return changerBlocage(conversationId, true);
}

export async function debloquer(conversationId: string) {
  return changerBlocage(conversationId, false);
}

/** Marque comme lus les messages reçus (pas les miens) d'une conversation. */
export async function marquerLus(conversationId: string): Promise<ResultatAction> {
  const conv = schemaId.safeParse(conversationId);
  if (!conv.success) return { ok: false, erreur: "Conversation invalide." };

  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connexion requise." };

  await supabase
    .from("messages")
    .update({ lu_at: new Date().toISOString() })
    .eq("conversation_id", conv.data)
    .neq("auteur_id", auth.user.id)
    .is("lu_at", null);

  return { ok: true };
}
