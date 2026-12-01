"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction, StatutCandidature } from "@/lib/types";

// Actions de l'espace entreprise (section 7.1). La RLS vérifie à chaque fois que le membre
// est bien recruteur de l'entreprise de l'offre : ces contrôles ne font que donner un message clair.

const texteFacultatif = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

const schemaOffre = z.object({
  id: z.uuid().optional(),
  titre: z.string().trim().min(3, "Le titre fait au moins 3 caractères.").max(120),
  type: z.enum(["alternance", "stage", "cdi"], { message: "Choisis un type de contrat." }),
  secteur: texteFacultatif(40),
  commune_insee: z.string().regex(/^[0-9AB]{5}$/, "Choisis une commune dans la liste.").nullable(),
  commune_nom: texteFacultatif(120),
  code_postal: texteFacultatif(5),
  departement: texteFacultatif(80),
  region: texteFacultatif(80),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  mode: z.enum(["site", "hybride", "teletravail"]),
  duree_mois: z.number().int().min(1, "Durée de 1 à 60 mois.").max(60, "Durée de 1 à 60 mois.").nullable(),
  debut: z.iso.date().nullable(),
  niveau: texteFacultatif(60),
  description: texteFacultatif(5000),
  technologies: z.array(z.string().trim().min(1).max(40)).max(15, "15 technologies maximum."),
});
export type DonneesOffre = z.input<typeof schemaOffre>;

/** Crée ou modifie une offre de mon entreprise. */
export async function enregistrerOffre(entree: DonneesOffre): Promise<ResultatAction<{ id: string }>> {
  const d = schemaOffre.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  if (d.data.mode !== "teletravail" && !d.data.commune_insee) return { ok: false, erreur: "Indique la commune du poste." };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { data: moi } = await supabase.from("profils").select("entreprise_id").eq("id", u.user.id).maybeSingle();
  if (!moi?.entreprise_id) return { ok: false, erreur: "Réservé aux recruteurs." };

  const { id, ...champs } = d.data;
  if (id) {
    const { error } = await supabase.from("offres").update(champs).eq("id", id);
    if (error) return { ok: false, erreur: "Offre non enregistrée." };
    revalidatePath("/entreprise", "layout");
    return { ok: true, donnees: { id }, message: "Offre mise à jour." };
  }
  const { data, error } = await supabase
    .from("offres")
    .insert({ ...champs, entreprise_id: moi.entreprise_id, auteur_id: u.user.id, statut: "ouverte" })
    .select("id")
    .single();
  if (error || !data) return { ok: false, erreur: "Offre non publiée." };
  revalidatePath("/entreprise", "layout");
  revalidatePath("/opportunites");
  return { ok: true, donnees: { id: data.id }, message: "Offre publiée." };
}

/** Met en pause, rouvre ou clôture une offre. */
export async function changerStatutOffre(id: string, statut: "ouverte" | "pause" | "close"): Promise<ResultatAction> {
  if (!z.uuid().safeParse(id).success || !["ouverte", "pause", "close"].includes(statut)) return { ok: false, erreur: "Action impossible." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.from("offres").update({ statut }).eq("id", id);
  if (error) return { ok: false, erreur: "Action impossible." };
  revalidatePath("/entreprise", "layout");
  revalidatePath("/opportunites");
  return { ok: true, message: statut === "pause" ? "Offre en pause." : statut === "close" ? "Offre clôturée." : "Offre rouverte." };
}

const STATUTS: StatutCandidature[] = ["vue", "discussion", "entretien", "retenue", "non_retenue"];

/** Change le statut d'une candidature : le candidat est prévenu (trigger de notification). */
export async function changerStatutCandidature(id: string, statut: StatutCandidature): Promise<ResultatAction> {
  if (!z.uuid().safeParse(id).success || !STATUTS.includes(statut)) return { ok: false, erreur: "Statut invalide." };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.from("candidatures").update({ statut }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, erreur: "Statut non modifié." };
  revalidatePath("/entreprise/candidatures");
  return { ok: true, message: "Statut mis à jour. Le candidat est prévenu." };
}

/**
 * « Proposer un entretien » : écrit au candidat dans la messagerie (texte + carte de l'offre),
 * puis passe la candidature à « Entretien ».
 */
export async function proposerEntretien(candidatureId: string): Promise<ResultatAction<{ conversationId: string }>> {
  if (!z.uuid().safeParse(candidatureId).success) return { ok: false, erreur: "Candidature invalide." };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { data: c } = await supabase
    .from("candidatures")
    .select("id, membre_id, offre_id, offres(titre), profils(prenom)")
    .eq("id", candidatureId)
    .maybeSingle();
  if (!c) return { ok: false, erreur: "Candidature introuvable." };
  const titre = (c.offres as unknown as { titre: string } | null)?.titre ?? "votre candidature";
  const prenom = (c.profils as unknown as { prenom: string } | null)?.prenom ?? "";

  const { data: conversationId, error: erreurConv } = await supabase.rpc("ouvrir_conversation", { autre_id: c.membre_id });
  if (erreurConv || !conversationId) return { ok: false, erreur: "Impossible d'écrire à ce candidat." };
  const texte = `Bonjour ${prenom}, votre candidature pour « ${titre} » nous a beaucoup plu. Je vous propose un entretien : quelles sont vos disponibilités cette semaine ou la suivante ?`;
  // Deux envois successifs : le texte, puis la carte de l'offre (dans cet ordre dans la conversation).
  const { error: erreurMsg } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, auteur_id: u.user.id, contenu: texte, type: "texte" });
  if (erreurMsg) return { ok: false, erreur: "Message non envoyé." };
  await supabase.from("messages").insert({ conversation_id: conversationId, auteur_id: u.user.id, contenu: "", type: "offre", ref_id: c.offre_id });
  const { error } = await supabase.from("candidatures").update({ statut: "entretien" }).eq("id", candidatureId);
  if (error) return { ok: false, erreur: "Message envoyé, mais statut non modifié." };
  revalidatePath("/entreprise/candidatures");
  return { ok: true, donnees: { conversationId: conversationId as string }, message: "Entretien proposé : message envoyé." };
}

/** Le recruteur ouvre un candidat : ses candidatures « envoyée » passent à « vue ». */
export async function marquerCandidatVu(membreId: string): Promise<void> {
  if (!z.uuid().safeParse(membreId).success) return;
  const supabase = await creerClientServeur();
  await supabase.rpc("marquer_candidatures_vues", { p_membre: membreId });
}

const schemaPage = z.object({
  nom: z.string().trim().min(2, "Le nom fait au moins 2 caractères.").max(120),
  logo_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Le logo doit être un lien https.")
    .transform((v) => (v === "" ? null : v)),
  description: texteFacultatif(3000),
  site: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Le site doit commencer par https://")
    .transform((v) => (v === "" ? null : v)),
  secteurs: z.array(z.string().min(1).max(40)).max(8),
  villes: z.array(z.string().trim().min(1).max(80)).max(20, "20 villes maximum."),
});
export type DonneesPageEntreprise = z.input<typeof schemaPage>;

/** Modifie la page publique de mon entreprise (/e/[slug]). */
export async function modifierPageEntreprise(entree: DonneesPageEntreprise): Promise<ResultatAction> {
  const d = schemaPage.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { data: moi } = await supabase.from("profils").select("entreprise_id").eq("id", u.user.id).maybeSingle();
  if (!moi?.entreprise_id) return { ok: false, erreur: "Réservé aux recruteurs." };
  const { data, error } = await supabase.from("entreprises").update(d.data).eq("id", moi.entreprise_id).select("slug");
  if (error?.message.includes("démonstration")) return { ok: false, erreur: "Page de démonstration : les modifications ne sont pas enregistrées." };
  if (error || !data?.length) return { ok: false, erreur: "Page non enregistrée." };
  revalidatePath("/entreprise", "layout");
  revalidatePath(`/e/${data[0].slug}`);
  return { ok: true, message: "Page entreprise mise à jour." };
}

/** Invite un membre existant (par son e-mail) à devenir recruteur de mon entreprise. */
export async function inviterRecruteur(email: string): Promise<ResultatAction<{ nom: string }>> {
  const d = z.email("Adresse e-mail invalide.").safeParse(email.trim());
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.rpc("inviter_recruteur", { p_email: d.data });
  if (error) {
    const connu = ["Aucun compte", "déjà recruteur", "Réservé", "démonstration"].some((m) => error.message.includes(m));
    return { ok: false, erreur: connu ? error.message : "Invitation impossible." };
  }
  revalidatePath("/entreprise/recruteurs");
  return { ok: true, donnees: { nom: data as string }, message: `${data} est maintenant recruteur.` };
}

/** Retire un recruteur de mon entreprise (pas moi-même). */
export async function retirerRecruteur(profilId: string): Promise<ResultatAction> {
  if (!z.uuid().safeParse(profilId).success) return { ok: false, erreur: "Membre invalide." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("retirer_recruteur", { p_profil: profilId });
  if (error) return { ok: false, erreur: error.message.includes("vous-même") ? error.message : "Retrait impossible." };
  revalidatePath("/entreprise/recruteurs");
  return { ok: true, message: "Recruteur retiré." };
}
