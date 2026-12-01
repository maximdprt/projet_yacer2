"use server";

import { revalidatePath } from "next/cache";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { lireFormulaireProjet, schemaProjet, schemaRepublication } from "@/lib/validation/projet";
import { premiereErreur } from "@/lib/validation/commun";
import type { ResultatAction } from "@/lib/types";

// Projets (= posts). GitHub = des liens : on vérifie seulement le format de l'URL
// (Zod), sans aucun appel à l'API GitHub (cadrage, décision 8).

/** Traduit une erreur de la base en message compréhensible. */
function messageErreurBase(message: string | undefined) {
  if (!message) return "Une erreur est survenue. Réessaie dans un instant.";
  if (message.includes("Limite atteinte")) return message.replace(/^.*?(Limite atteinte)/, "$1");
  if (message.includes("Onglet invalide")) return "Cet onglet ne t'appartient pas.";
  if (message.includes("row-level security")) return "Tu n'as pas le droit de faire cette action.";
  if (message.includes("duplicate key")) return "C'est déjà fait.";
  return "Une erreur est survenue. Réessaie dans un instant.";
}

/** Champs d'un projet tels qu'écrits en base (mêmes colonnes en création et en modification). */
function colonnesProjet(p: ReturnType<typeof schemaProjet.parse>) {
  return {
    onglet_id: p.onglet_id,
    titre: p.titre,
    texte: p.texte,
    github_url: p.github_url,
    demo_url: p.demo_url,
    stack: p.stack,
    fait_moi_meme: p.fait_moi_meme,
    a_relire: p.a_relire,
    construit_avec: p.construit_avec,
  };
}

/** Publier un projet depuis le composeur « Commencer un post ». Renvoie l'id du post. */
export async function publierProjet(_etat: ResultatAction<string> | null, fd: FormData): Promise<ResultatAction<string>> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour publier." };

  const analyse = schemaProjet.safeParse(lireFormulaireProjet(fd));
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };

  const { data, error } = await supabase
    .from("projets")
    .insert({ auteur_id: auth.user.id, ...colonnesProjet(analyse.data) })
    .select("id")
    .single();
  if (error || !data) return { ok: false, erreur: messageErreurBase(error?.message) };

  revalidatePath("/fil");
  return { ok: true, donnees: data.id as string, message: "Ton post est publié." };
}

/** Modifier un projet (auteur seulement, garanti par la RLS). */
export async function modifierProjet(_etat: ResultatAction<string> | null, fd: FormData): Promise<ResultatAction<string>> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour modifier ce post." };

  const id = String(fd.get("id") ?? "");
  const analyse = schemaProjet.safeParse(lireFormulaireProjet(fd));
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };

  const { error } = await supabase
    .from("projets")
    .update(colonnesProjet(analyse.data))
    .eq("id", id)
    .eq("auteur_id", auth.user.id);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath(`/projet/${id}`);
  revalidatePath("/fil");
  return { ok: true, donnees: id, message: "Post modifié." };
}

/** Supprimer un projet (auteur seulement). */
export async function supprimerProjet(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.from("projets").delete().eq("id", projetId).eq("auteur_id", auth.user.id);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath("/fil");
  return { ok: true, message: "Post supprimé." };
}

/** Republier un post : il apparaît dans le fil de mes abonnés (« X a republié »). */
export async function republier(projetId: string, commentaire?: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour republier." };

  const analyse = schemaRepublication.safeParse({ projet_id: projetId, commentaire: commentaire ?? "" });
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };

  const { error } = await supabase.from("republications").insert({
    profil_id: auth.user.id,
    projet_id: analyse.data.projet_id,
    commentaire: analyse.data.commentaire,
  });
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath("/fil");
  revalidatePath(`/projet/${projetId}`);
  return { ok: true, message: "Post republié auprès de tes abonnés." };
}

/** Retirer ma republication. */
export async function retirerRepublication(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase
    .from("republications")
    .delete()
    .eq("profil_id", auth.user.id)
    .eq("projet_id", projetId);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath("/fil");
  revalidatePath(`/projet/${projetId}`);
  return { ok: true, message: "Republication retirée." };
}

/** Enregistrer un post (privé : seul moi le vois dans « Enregistrés »). */
export async function enregistrer(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour enregistrer." };

  const { error } = await supabase.from("enregistrements").insert({ profil_id: auth.user.id, projet_id: projetId });
  if (error && !error.message.includes("duplicate key")) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath("/fil");
  return { ok: true, message: "Post enregistré." };
}

/** Retirer un post des enregistrés. */
export async function retirerEnregistrement(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase
    .from("enregistrements")
    .delete()
    .eq("profil_id", auth.user.id)
    .eq("projet_id", projetId);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath("/fil");
  return { ok: true, message: "Retiré des enregistrés." };
}
