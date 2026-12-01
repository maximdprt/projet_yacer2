"use server";

import { revalidatePath } from "next/cache";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { schemaCommentaire, schemaSignalement } from "@/lib/validation/projet";
import { premiereErreur } from "@/lib/validation/commun";
import type { ResultatAction } from "@/lib/types";

/** Récupère le membre connecté, ou null. */
async function contexte() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, moi: data.user };
}

// -----------------------------------------------------------------------------
// J'aime (un seul type de réaction)
// -----------------------------------------------------------------------------
export async function basculerLike(projetId: string, aimer: boolean): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi pour aimer un projet." };

  const { error } = aimer
    ? await supabase.from("likes").upsert({ projet_id: projetId, profil_id: moi.id }, { onConflict: "projet_id,profil_id", ignoreDuplicates: true })
    : await supabase.from("likes").delete().eq("projet_id", projetId).eq("profil_id", moi.id);

  if (error) return { ok: false, erreur: "Impossible d'enregistrer ton « J'aime »." };
  revalidatePath(`/projet/${projetId}`);
  return { ok: true };
}

// -----------------------------------------------------------------------------
// Commentaires (= conseils). Un seul niveau de réponse, vérifié par la base.
// -----------------------------------------------------------------------------
export async function commenter(_etat: ResultatAction | null, fd: FormData): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi pour commenter." };

  const analyse = schemaCommentaire.safeParse({
    projet_id: fd.get("projet_id"),
    parent_id: fd.get("parent_id"),
    contenu: fd.get("contenu") ?? "",
  });
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };

  const { error } = await supabase.from("commentaires").insert({
    projet_id: analyse.data.projet_id,
    parent_id: analyse.data.parent_id,
    contenu: analyse.data.contenu,
    auteur_id: moi.id,
  });

  if (error) {
    if (error.message.includes("premier niveau")) {
      return { ok: false, erreur: "On ne peut répondre qu'à un commentaire principal, pas à une réponse." };
    }
    if (error.message.includes("Limite atteinte")) return { ok: false, erreur: "Limite atteinte : 60 commentaires par heure." };
    return { ok: false, erreur: "Impossible de publier ton commentaire." };
  }

  revalidatePath(`/projet/${analyse.data.projet_id}`);
  return { ok: true, message: "Commentaire publié." };
}

export async function supprimerCommentaire(commentaireId: string, projetId: string): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.from("commentaires").delete().eq("id", commentaireId).eq("auteur_id", moi.id);
  if (error) return { ok: false, erreur: "Impossible de supprimer ce commentaire." };
  revalidatePath(`/projet/${projetId}`);
  return { ok: true };
}

// -----------------------------------------------------------------------------
// Suivre (abonnement à sens unique)
// -----------------------------------------------------------------------------
export async function basculerSuivi(suiviId: string, suivre: boolean): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi pour suivre un membre." };
  if (moi.id === suiviId) return { ok: false, erreur: "Tu ne peux pas te suivre toi-même." };

  const { error } = suivre
    ? await supabase.from("abonnements").upsert({ suiveur_id: moi.id, suivi_id: suiviId }, { onConflict: "suiveur_id,suivi_id", ignoreDuplicates: true })
    : await supabase.from("abonnements").delete().eq("suiveur_id", moi.id).eq("suivi_id", suiviId);

  if (error) return { ok: false, erreur: "Impossible de mettre à jour l'abonnement." };
  revalidatePath("/fil");
  revalidatePath("/reseau");
  return { ok: true };
}

// -----------------------------------------------------------------------------
// Signaler (DSA) : chaque signalement part en alerte vers l'équipe (trigger SQL).
// -----------------------------------------------------------------------------
export async function signaler(_etat: ResultatAction | null, fd: FormData): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi pour signaler un contenu." };

  const analyse = schemaSignalement.safeParse({
    cible_type: fd.get("cible_type"),
    cible_id: fd.get("cible_id"),
    raison: fd.get("raison") ?? "",
  });
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };

  const { error } = await supabase.from("signalements").insert({ ...analyse.data, auteur_id: moi.id });
  if (error) return { ok: false, erreur: "Impossible d'envoyer le signalement." };
  return { ok: true, message: "Merci. L'équipe a été prévenue et va vérifier." };
}
