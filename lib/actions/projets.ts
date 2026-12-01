"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { verifierDepotPublic } from "@/lib/github";
import { lireFormulaireProjet, schemaProjet } from "@/lib/validation/projet";
import { premiereErreur } from "@/lib/validation/commun";
import type { ResultatAction } from "@/lib/types";

/** Traduit une erreur de la base en message compréhensible. */
function messageErreurBase(message: string | undefined) {
  if (!message) return "Une erreur est survenue. Réessaie dans un instant.";
  if (message.includes("Limite atteinte")) return message.replace(/^.*?(Limite atteinte)/, "$1");
  if (message.includes("Onglet invalide")) return "Cet onglet ne t'appartient pas.";
  if (message.includes("row-level security")) return "Tu n'as pas le droit de faire cette action.";
  return "Une erreur est survenue. Réessaie dans un instant.";
}

/** Le dépôt doit être public : on ne lit jamais un dépôt privé. */
async function controlerDepot(url: string): Promise<string | null> {
  try {
    const depot = await verifierDepotPublic(url);
    if (!depot.public) return "Ce dépôt est introuvable ou privé. Rends-le public pour le publier.";
    return null;
  } catch {
    return "Impossible de vérifier le dépôt GitHub pour l'instant. Réessaie dans un instant.";
  }
}

/**
 * Publier un projet. Le trigger SQL crée la tâche `resume_ia` si le junior
 * a laissé la case cochée ; le worker la traite dans la minute.
 */
export async function publierProjet(_etat: ResultatAction<string> | null, fd: FormData): Promise<ResultatAction<string>> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour publier." };

  const analyse = schemaProjet.safeParse(lireFormulaireProjet(fd));
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };
  const p = analyse.data;

  const erreurDepot = await controlerDepot(p.github_url);
  if (erreurDepot) return { ok: false, erreur: erreurDepot };

  const { data, error } = await supabase
    .from("projets")
    .insert({
      auteur_id: auth.user.id,
      onglet_id: p.onglet_id,
      titre: p.titre,
      texte: p.texte,
      github_url: p.github_url,
      demo_url: p.demo_url,
      stack: p.stack,
      fait_moi_meme: p.fait_moi_meme,
      a_relire: p.a_relire,
      construit_avec: p.construit_avec,
      usage_ia: p.construit_avec === "sans_ia" ? null : p.usage_ia,
      resume_active: p.resume_active,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, erreur: messageErreurBase(error?.message) };

  revalidatePath("/fil");
  redirect(`/p/${data.id}`);
}

/** Modifier un projet (auteur seulement, garanti par la RLS). */
export async function modifierProjet(_etat: ResultatAction<string> | null, fd: FormData): Promise<ResultatAction<string>> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour modifier ce projet." };

  const id = String(fd.get("id") ?? "");
  const analyse = schemaProjet.safeParse(lireFormulaireProjet(fd));
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };
  const p = analyse.data;

  // On ne revérifie le dépôt que si le lien change (le résumé n'est recalculé que dans ce cas).
  const { data: actuel } = await supabase.from("projets").select("github_url, auteur_id").eq("id", id).maybeSingle();
  if (!actuel || actuel.auteur_id !== auth.user.id) return { ok: false, erreur: "Projet introuvable." };
  if (actuel.github_url !== p.github_url) {
    const erreurDepot = await controlerDepot(p.github_url);
    if (erreurDepot) return { ok: false, erreur: erreurDepot };
  }

  const { error } = await supabase
    .from("projets")
    .update({
      onglet_id: p.onglet_id,
      titre: p.titre,
      texte: p.texte,
      github_url: p.github_url,
      demo_url: p.demo_url,
      stack: p.stack,
      fait_moi_meme: p.fait_moi_meme,
      a_relire: p.a_relire,
      construit_avec: p.construit_avec,
      usage_ia: p.construit_avec === "sans_ia" ? null : p.usage_ia,
      resume_active: p.resume_active,
    })
    .eq("id", id);

  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath(`/p/${id}`);
  revalidatePath("/fil");
  redirect(`/p/${id}`);
}

/** Supprimer un projet (auteur seulement). */
export async function supprimerProjet(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.from("projets").delete().eq("id", projetId).eq("auteur_id", auth.user.id);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath("/fil");
  return { ok: true, message: "Projet supprimé." };
}

/** Le junior retire son accord : le résumé IA est supprimé immédiatement (trigger SQL). */
export async function retirerResumeIA(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase
    .from("projets")
    .update({ resume_active: false })
    .eq("id", projetId)
    .eq("auteur_id", auth.user.id);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath(`/p/${projetId}`);
  return { ok: true, message: "Résumé supprimé." };
}

/** Le junior réactive le résumé IA : une nouvelle tâche `resume_ia` est créée. */
export async function reactiverResumeIA(projetId: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase
    .from("projets")
    .update({ resume_active: true })
    .eq("id", projetId)
    .eq("auteur_id", auth.user.id);
  if (error) return { ok: false, erreur: messageErreurBase(error.message) };

  revalidatePath(`/p/${projetId}`);
  return { ok: true, message: "Résumé demandé." };
}
