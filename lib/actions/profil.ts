"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

/** Un membre connecté ouvre un lien d'invitation : rattaché à l'école et certifié. */
export async function rejoindreEcole(code: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("rejoindre_ecole", { p_code: code });
  if (error) return { ok: false, erreur: error.message.includes("inconnu") ? "Lien d'invitation inconnu." : "Impossible de rejoindre l'école." };
  revalidatePath("/profil");
  return { ok: true };
}

const REGIONS = [
  "Auvergne-Rhône-Alpes", "Bourgogne-Franche-Comté", "Bretagne", "Centre-Val de Loire", "Corse", "Grand Est", "Hauts-de-France",
  "Île-de-France", "Normandie", "Nouvelle-Aquitaine", "Occitanie", "Pays de la Loire", "Provence-Alpes-Côte d'Azur",
] as const;

const vide = (v: unknown) => (v === "" ? null : v);
const schemaProfil = z.object({
  prenom: z.string().trim().min(1, "Prénom requis.").max(60),
  nom: z.string().trim().min(1, "Nom requis.").max(60),
  pseudo: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_.-]{2,29}$/, "Pseudo : 3 à 30 caractères (lettres, chiffres, . _ -)."),
  accroche: z.preprocess(vide, z.string().trim().max(160, "Accroche : 160 caractères maximum.").nullable()),
  titre: z.preprocess(vide, z.string().trim().max(120).nullable()),
  statut: z.enum(["etudiant", "pro"]),
  formation: z.preprocess(vide, z.string().trim().max(120).nullable()),
  avatar_url: z.preprocess(vide, z.string().url().nullable()),
  commune_insee: z.preprocess(vide, z.string().regex(/^[0-9AB]{5}$/).nullable()),
  commune_nom: z.preprocess(vide, z.string().max(120).nullable()),
  code_postal: z.preprocess(vide, z.string().regex(/^\d{5}$/).nullable()),
  departement: z.preprocess(vide, z.string().max(80).nullable()),
  region: z.preprocess(vide, z.string().max(80).nullable()),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  mobilite_km: z.number().int().min(0).max(1000),
  regions_acceptees: z.array(z.enum(REGIONS)).max(13),
  teletravail_ok: z.boolean(),
  recherche_contrats: z.array(z.enum(["alternance", "stage", "cdi"])).max(3),
  rythme: z.preprocess(vide, z.string().trim().max(80).nullable()),
  disponibilite: z.preprocess(vide, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
  secteurs: z.array(z.string()).max(3, "3 secteurs maximum."),
  competences: z.array(z.string().trim().min(1).max(40)).max(20, "20 compétences maximum."),
  github_pseudo: z.preprocess(vide, z.string().trim().regex(/^[A-Za-z0-9-]{1,39}$/, "Pseudo GitHub invalide.").nullable()),
  portfolio_url: z.preprocess(vide, z.string().trim().regex(/^https:\/\//, "Le portfolio doit commencer par https://").nullable()),
  // Absent = on garde le CV actuel (ex. CV de démo statique).
  cv_url: z.preprocess(vide, z.string().trim().regex(/^https:\/\//, "Le lien du CV doit commencer par https://").nullable()).optional(),
  cv_chemin: z.preprocess(vide, z.string().nullable()),
  visible_recruteurs: z.boolean(),
  afficher_en_ligne: z.boolean(),
  lecture_auto: z.boolean(),
  ecole_id: z.preprocess(vide, z.uuid().nullable()),
});
export type DonneesProfil = z.input<typeof schemaProfil>;

// Les comptes de démo sont partagés par tous les visiteurs : la base refuse de les modifier (migration 8).
const MESSAGE_DEMO = "Profil de démonstration partagé : les modifications ne sont pas enregistrées.";

async function estDemo(supabase: Awaited<ReturnType<typeof creerClientServeur>>, id: string) {
  const { data } = await supabase.from("profils").select("demo").eq("id", id).maybeSingle();
  return Boolean(data?.demo);
}

/** Enregistre « Modifier le profil ». L'école passe par une demande de certification. */
export async function mettreAJourProfil(entree: DonneesProfil): Promise<ResultatAction> {
  const d = schemaProfil.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { ecole_id, ...champs } = d.data;
  if (champs.cv_chemin && !champs.cv_chemin.startsWith(`${u.user.id}/`)) return { ok: false, erreur: "CV invalide." };

  const { data: actuel } = await supabase.from("profils").select("ecole_id, type, demo").eq("id", u.user.id).single();
  if (actuel?.demo) return { ok: false, erreur: MESSAGE_DEMO };
  const { error } = await supabase.from("profils").update(champs).eq("id", u.user.id);
  if (error) return { ok: false, erreur: error.code === "23505" ? "Ce pseudo est déjà pris." : "Enregistrement impossible." };
  if (actuel?.type === "membre" && (actuel.ecole_id ?? null) !== ecole_id) {
    await supabase.rpc("declarer_ecole", { p_ecole: ecole_id });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const schemaExperience = z.object({
  poste: z.string().trim().min(2, "Poste requis.").max(120),
  entreprise: z.string().trim().min(1, "Entreprise requise.").max(120),
  ville: z.preprocess(vide, z.string().trim().max(120).nullable()),
  debut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de début requise."),
  fin: z.preprocess(vide, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
  technologies: z.array(z.string().trim().min(1).max(40)).max(15),
  description: z.preprocess(vide, z.string().trim().max(1500).nullable()),
});

export async function ajouterExperience(entree: z.input<typeof schemaExperience>): Promise<ResultatAction<{ id: string }>> {
  const d = schemaExperience.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  if (d.data.fin && d.data.fin < d.data.debut) return { ok: false, erreur: "La fin doit être après le début." };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  if (await estDemo(supabase, u.user.id)) return { ok: false, erreur: MESSAGE_DEMO };
  const { data, error } = await supabase.from("experiences").insert({ ...d.data, profil_id: u.user.id }).select("id").single();
  if (error) return { ok: false, erreur: "Expérience non enregistrée." };
  revalidatePath("/", "layout");
  return { ok: true, donnees: { id: data.id } };
}

export async function supprimerExperience(id: string): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  if (await estDemo(supabase, u.user.id)) return { ok: false, erreur: MESSAGE_DEMO };
  const { error } = await supabase.from("experiences").delete().eq("id", id).eq("profil_id", u.user.id);
  if (error) return { ok: false, erreur: "Suppression impossible." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Lien temporaire (5 min) vers un CV déposé en PDF : le Storage vérifie que j'y ai droit. */
export async function lienCvPrive(membreId: string): Promise<ResultatAction<{ url: string }>> {
  if (!z.uuid().safeParse(membreId).success) return { ok: false, erreur: "Membre invalide." };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.storage.from("cv").createSignedUrl(`${membreId}/cv.pdf`, 300);
  if (error || !data) return { ok: false, erreur: "CV non disponible." };
  return { ok: true, donnees: { url: data.signedUrl } };
}
