"use server";

import { revalidatePath } from "next/cache";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { schemaEchange, schemaRecommandation } from "@/lib/validation/porte";
import { premiereErreur } from "@/lib/validation/commun";
import type { ResultatAction } from "@/lib/types";

/**
 * Les portes : la base vérifie elle-même qui a le droit (RLS + peut_ouvrir_porte) :
 * un pro vérifié, en poste, qui a commenté CE projet. Ici on traduit les refus.
 */
function traduireErreur(message: string | undefined, code?: string) {
  if (code === "23505") return "Tu as déjà ouvert cette porte à ce junior.";
  if (message?.includes("row-level security")) {
    return "Seul un pro vérifié qui a commenté ce projet peut ouvrir une porte.";
  }
  return "Impossible d'enregistrer ta demande. Réessaie dans un instant.";
}

async function contexte() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, moi: data.user };
}

/** Récupère l'auteur du projet (le junior), via la RLS publique des projets. */
async function auteurDuProjet(supabase: Awaited<ReturnType<typeof creerClientServeur>>, projetId: string) {
  const { data } = await supabase.from("projets").select("auteur_id").eq("id", projetId).maybeSingle();
  return (data?.auteur_id as string | undefined) ?? null;
}

// -----------------------------------------------------------------------------
// Côté pro
// -----------------------------------------------------------------------------

/** Recommander (porte n° 1). Rien n'est envoyé au clic : le junior reçoit une demande. */
export async function recommander(_etat: ResultatAction | null, fd: FormData): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const analyse = schemaRecommandation.safeParse({
    projet_id: fd.get("projet_id"),
    message: fd.get("message") ?? "",
    poste_vise: fd.get("poste_vise") ?? "",
    transmission_demandee: fd.get("transmission_demandee"),
  });
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };
  const r = analyse.data;

  const juniorId = await auteurDuProjet(supabase, r.projet_id);
  if (!juniorId) return { ok: false, erreur: "Projet introuvable." };

  const { error } = await supabase.from("portes").insert({
    type: "recommandation",
    pro_id: moi.id,
    junior_id: juniorId,
    projet_id: r.projet_id,
    message: r.message,
    poste_vise: r.poste_vise,
    transmission_demandee: r.transmission_demandee,
  });
  if (error) return { ok: false, erreur: traduireErreur(error.message, error.code) };

  revalidatePath(`/projet/${r.projet_id}`);
  return {
    ok: true,
    message: "Recommandation envoyée au junior. Il choisira de l'afficher et, si tu l'as demandé, d'accepter la transmission.",
  };
}

/** Proposer un échange (porte n° 2) : ouvre une conversation avec une carte « Choisir un créneau ». */
export async function proposerEchange(_etat: ResultatAction | null, fd: FormData): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const analyse = schemaEchange.safeParse({
    projet_id: fd.get("projet_id"),
    message: fd.get("message") ?? "",
    lien_rdv: fd.get("lien_rdv") ?? "",
  });
  if (!analyse.success) return { ok: false, erreur: premiereErreur(analyse.error) };
  const e = analyse.data;

  const juniorId = await auteurDuProjet(supabase, e.projet_id);
  if (!juniorId) return { ok: false, erreur: "Projet introuvable." };

  const { error } = await supabase.from("portes").insert({
    type: "echange",
    pro_id: moi.id,
    junior_id: juniorId,
    projet_id: e.projet_id,
    message: e.message,
    lien_rdv: e.lien_rdv,
  });
  if (error) return { ok: false, erreur: traduireErreur(error.message, error.code) };

  revalidatePath(`/projet/${e.projet_id}`);
  revalidatePath("/messagerie");
  return { ok: true, message: "Proposition envoyée. Une conversation s'est ouverte dans ta messagerie." };
}

// -----------------------------------------------------------------------------
// Côté junior (il ne modifie que « affichee » et « statut », garanti par la base)
// -----------------------------------------------------------------------------

/** Afficher ou masquer une recommandation sur mon profil (afficher = accepter). */
export async function afficherRecommandation(porteId: string, afficher: boolean): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.from("portes").update({ affichee: afficher }).eq("id", porteId).eq("junior_id", moi.id);
  if (error) return { ok: false, erreur: "Impossible de mettre à jour la recommandation." };

  revalidatePath("/demandes");
  return { ok: true, message: afficher ? "Recommandation affichée sur ton profil." : "Recommandation retirée de ton profil." };
}

/** Accepter un échange (ou une recommandation sans l'afficher). */
export async function accepterPorte(porteId: string): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.from("portes").update({ statut: "acceptee" }).eq("id", porteId).eq("junior_id", moi.id);
  if (error) return { ok: false, erreur: "Impossible d'accepter cette demande." };
  revalidatePath("/demandes");
  return { ok: true, message: "Demande acceptée." };
}

/** Refuser une porte. */
export async function refuserPorte(porteId: string): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.from("portes").update({ statut: "refusee" }).eq("id", porteId).eq("junior_id", moi.id);
  if (error) return { ok: false, erreur: "Impossible de refuser cette demande." };
  revalidatePath("/demandes");
  return { ok: true, message: "Demande refusée." };
}

/**
 * Accorder ou retirer la transmission du profil à l'entreprise du pro.
 * La fonction SQL rédige elle-même le texte exact du consentement, l'enregistre
 * dans `consentements` et, après un accord, crée la tâche d'envoi de la fiche au pro.
 */
export async function repondreTransmission(porteId: string, accorde: boolean): Promise<ResultatAction> {
  const { supabase, moi } = await contexte();
  if (!moi) return { ok: false, erreur: "Connecte-toi." };

  const { error } = await supabase.rpc("repondre_transmission", { p_porte: porteId, p_accorde: accorde });
  if (error) return { ok: false, erreur: "Impossible d'enregistrer ta réponse." };

  revalidatePath("/demandes");
  return {
    ok: true,
    message: accorde
      ? "Accord enregistré. Le pro va recevoir ta fiche récapitulative."
      : "Retrait enregistré. Le pro a été prévenu.",
  };
}
