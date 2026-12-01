"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { coche, premiereErreur, schemaEmails, schemaVisibilite, texte } from "@/lib/validation/profil";
import type { ResultatAction } from "@/lib/types";

/**
 * Visibilité choisie et réversible : « Visible et joignable par les recruteurs »,
 * « Profil masqué », « Afficher mon statut en ligne ».
 */
export async function mettreAJourVisibilite(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connexion requise." };

  const resultat = schemaVisibilite.safeParse({
    visible_recruteurs: coche(formData, "visible_recruteurs"),
    profil_masque: coche(formData, "profil_masque"),
    afficher_en_ligne: coche(formData, "afficher_en_ligne"),
  });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };

  const { error } = await supabase.from("profils").update(resultat.data).eq("id", auth.user.id);
  if (error) return { ok: false, erreur: "Enregistrement impossible." };
  revalidatePath("/reglages");
  return { ok: true, message: "Visibilité enregistrée." };
}

/** Préférences d'e-mails (une clé par type d'événement) et résumé quotidien des pros. */
export async function mettreAJourEmails(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connexion requise." };

  const resultat = schemaEmails.safeParse({
    conseil: coche(formData, "conseil"),
    reponse: coche(formData, "reponse"),
    porte: coche(formData, "porte"),
    message: coche(formData, "message"),
    preuve: coche(formData, "preuve"),
    digest_quotidien: coche(formData, "digest_quotidien"),
  });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };
  const { digest_quotidien, ...prefs } = resultat.data;

  const { error } = await supabase
    .from("profils")
    .update({ prefs_emails: prefs, digest_quotidien })
    .eq("id", auth.user.id);
  if (error) return { ok: false, erreur: "Enregistrement impossible." };
  revalidatePath("/reglages");
  return { ok: true, message: "Préférences enregistrées." };
}

/**
 * Suppression du compte en libre-service (droit à l'effacement).
 * 1. on efface les fichiers de preuves de l'élève dans le bucket privé ;
 * 2. on supprime le compte Auth (client admin) : toutes les tables suivent
 *    en cascade (profil, projets, messages, consentements…) ;
 * 3. on ferme la session.
 */
export async function supprimerCompte(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  if (texte(formData, "confirmation").trim().toUpperCase() !== "SUPPRIMER") {
    return { ok: false, erreur: "Tape SUPPRIMER pour confirmer." };
  }
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connexion requise." };
  const moiId = auth.user.id;

  const admin = creerClientAdmin();
  const { data: preuves } = await admin.from("preuves").select("fichier_chemin").eq("etudiant_id", moiId);
  const chemins = (preuves ?? []).map((p) => p.fichier_chemin as string | null).filter((c): c is string => Boolean(c));
  if (chemins.length > 0) {
    const { error } = await admin.storage.from("preuves").remove(chemins);
    if (error) return { ok: false, erreur: "Impossible d'effacer tes fichiers pour le moment. Réessaie plus tard." };
  }

  const { error } = await admin.auth.admin.deleteUser(moiId);
  if (error) return { ok: false, erreur: "Suppression impossible pour le moment. Écris-nous à l'adresse de contact." };

  await supabase.auth.signOut();
  redirect("/?compte=supprime");
}
