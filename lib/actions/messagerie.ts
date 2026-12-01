"use server";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { EMOJIS_REACTION, type Message, type ResultatAction } from "@/lib/types";

/*
 * Actions de la messagerie (section 7 du cadrage). Toutes passent par le client
 * serveur « membre » : la RLS vérifie qu'on est participant, que la conversation
 * n'est pas bloquée, et peut_ecrire() pour une nouvelle conversation.
 */

const schemaId = z.string().uuid();
const schemaContenu = z.string().trim().max(2000, "Message trop long (2000 caractères maximum).");
const schemaType = z.enum(["texte", "like", "post"]);
const schemaEmoji = z.enum(EMOJIS_REACTION);

/** Traduit les erreurs SQL connues en messages clairs. */
function traduireErreur(message: string | undefined): string {
  const m = message ?? "";
  if (m.includes("Limite atteinte")) return m;
  if (m.includes("écrire en premier")) return "Tu ne peux pas écrire en premier à ce membre.";
  if (m.includes("Connexion requise")) return "Connecte-toi pour utiliser la messagerie.";
  if (m.includes("row-level security") || m.includes("bloqu")) return "Cette conversation est bloquée ou inaccessible.";
  return "Action impossible pour le moment. Réessaie dans un instant.";
}

async function moiConnecte() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, moiId: data.user?.id ?? null };
}

/** Ouvre (ou retrouve) la conversation avec destId. Renvoie son identifiant. */
export async function ouvrirConversation(destId: string): Promise<ResultatAction<string>> {
  const dest = schemaId.safeParse(destId);
  if (!dest.success) return { ok: false, erreur: "Destinataire invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour utiliser la messagerie." };

  const { data, error } = await supabase.rpc("ouvrir_ou_trouver_conversation", { a: moiId, b: dest.data });
  if (error || !data) return { ok: false, erreur: traduireErreur(error?.message) };
  return { ok: true, donnees: data as string };
}

/**
 * Envoie un message : texte, « J'aime » rapide (👍) ou post partagé (projet_id).
 * Renvoie la ligne créée (pour remplacer le message optimiste).
 */
export async function envoyerMessage(
  conversationId: string,
  contenu: string,
  type: "texte" | "like" | "post" = "texte",
  projetId?: string | null,
): Promise<ResultatAction<Message>> {
  const conv = schemaId.safeParse(conversationId);
  const genre = schemaType.safeParse(type);
  const texte = schemaContenu.safeParse(contenu ?? "");
  if (!conv.success || !genre.success) return { ok: false, erreur: "Message invalide." };
  if (!texte.success) return { ok: false, erreur: texte.error.issues[0]?.message ?? "Message invalide." };
  if (genre.data === "texte" && texte.data.length === 0) return { ok: false, erreur: "Le message est vide." };
  if (genre.data === "post" && !schemaId.safeParse(projetId).success) return { ok: false, erreur: "Projet invalide." };

  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour utiliser la messagerie." };

  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conv.data,
      auteur_id: moiId,
      contenu: genre.data === "like" ? "👍" : texte.data,
      type: genre.data,
      projet_id: genre.data === "post" ? projetId : null,
    })
    .select("*")
    .single();
  if (error || !data) return { ok: false, erreur: traduireErreur(error?.message) };
  return { ok: true, donnees: data as Message };
}

/** Supprime mon message : il s'affiche ensuite « Message supprimé ». */
export async function supprimerMessage(messageId: string): Promise<ResultatAction> {
  const id = schemaId.safeParse(messageId);
  if (!id.success) return { ok: false, erreur: "Message invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase.from("messages").update({ supprime: true }).eq("id", id.data).eq("auteur_id", moiId);
  if (error) return { ok: false, erreur: traduireErreur(error.message) };
  return { ok: true };
}

/** Ajoute une réaction emoji (👍 ❤️ 😂 😮 👏 🚀) à un message. */
export async function reagir(messageId: string, emoji: string): Promise<ResultatAction> {
  const id = schemaId.safeParse(messageId);
  const e = schemaEmoji.safeParse(emoji);
  if (!id.success || !e.success) return { ok: false, erreur: "Réaction invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase.from("reactions_messages").insert({ message_id: id.data, profil_id: moiId, emoji: e.data });
  // Déjà présente (clé primaire) : on considère que c'est bon.
  if (error && !error.message.includes("duplicate")) return { ok: false, erreur: traduireErreur(error.message) };
  return { ok: true };
}

/** Retire ma réaction. */
export async function retirerReaction(messageId: string, emoji: string): Promise<ResultatAction> {
  const id = schemaId.safeParse(messageId);
  const e = schemaEmoji.safeParse(emoji);
  if (!id.success || !e.success) return { ok: false, erreur: "Réaction invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase
    .from("reactions_messages")
    .delete()
    .eq("message_id", id.data)
    .eq("profil_id", moiId)
    .eq("emoji", e.data);
  if (error) return { ok: false, erreur: traduireErreur(error.message) };
  return { ok: true };
}

/** Modifie MA ligne de participant (lu, archive, sourdine, blocage). */
async function majParticipant(
  conversationId: string,
  champs: Partial<{ dernier_lu_at: string; archivee: boolean; sourdine: boolean; bloque: boolean }>,
  message?: string,
): Promise<ResultatAction> {
  const conv = schemaId.safeParse(conversationId);
  if (!conv.success) return { ok: false, erreur: "Conversation invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase
    .from("participants")
    .update(champs)
    .eq("conversation_id", conv.data)
    .eq("profil_id", moiId);
  if (error) return { ok: false, erreur: traduireErreur(error.message) };
  return { ok: true, message };
}

/** Marque la conversation comme lue (sert aux non-lus et au « Vu » de l'autre). */
export async function marquerLu(conversationId: string) {
  return majParticipant(conversationId, { dernier_lu_at: new Date().toISOString() });
}

/** Marque comme non lue : on recule ma date de lecture juste avant le dernier message reçu. */
export async function marquerNonLu(conversationId: string): Promise<ResultatAction> {
  const conv = schemaId.safeParse(conversationId);
  if (!conv.success) return { ok: false, erreur: "Conversation invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const { data } = await supabase
    .from("messages")
    .select("created_at")
    .eq("conversation_id", conv.data)
    .neq("auteur_id", moiId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return { ok: false, erreur: "Aucun message reçu dans cette conversation." };
  const avant = new Date(new Date(data.created_at as string).getTime() - 1).toISOString();
  return majParticipant(conv.data, { dernier_lu_at: avant }, "Conversation marquée comme non lue.");
}

export async function archiver(conversationId: string, archivee: boolean) {
  return majParticipant(conversationId, { archivee }, archivee ? "Conversation archivée." : "Conversation désarchivée.");
}

export async function mettreEnSourdine(conversationId: string, sourdine: boolean) {
  return majParticipant(
    conversationId,
    { sourdine },
    sourdine ? "Conversation en sourdine : plus d'e-mail pour celle-ci." : "Sourdine retirée.",
  );
}

/** Bloque (ou débloque) : plus personne ne peut écrire dans la conversation. */
export async function bloquer(conversationId: string, bloque: boolean) {
  return majParticipant(conversationId, { bloque }, bloque ? "Membre bloqué." : "Membre débloqué.");
}

/** « Supprimer » la conversation = la quitter (l'autre personne la garde). */
export async function quitterConversation(conversationId: string): Promise<ResultatAction> {
  const conv = schemaId.safeParse(conversationId);
  if (!conv.success) return { ok: false, erreur: "Conversation invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase.from("participants").delete().eq("conversation_id", conv.data).eq("profil_id", moiId);
  if (error) return { ok: false, erreur: traduireErreur(error.message) };
  return { ok: true, message: "Conversation supprimée." };
}
