"use server";
import { revalidatePath } from "next/cache";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { echapperIlike } from "@/lib/utils";
import {
  coche,
  premiereErreur,
  schemaExperience,
  schemaFormation,
  schemaOnglet,
  schemaProfil,
  texte,
  valeurs,
} from "@/lib/validation/profil";
import type { ResultatAction } from "@/lib/types";

/** Client + identifiant du membre connecté (ou erreur). */
async function contexte() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, moiId: data.user?.id ?? null };
}

/** Rafraîchit les pages qui affichent le profil. */
async function rafraichir(supabase: Awaited<ReturnType<typeof creerClientServeur>>, moiId: string) {
  const { data } = await supabase.from("profils").select("pseudo").eq("id", moiId).maybeSingle();
  revalidatePath("/profil/modifier");
  if (data?.pseudo) revalidatePath(`/in/${data.pseudo}`);
}

// -----------------------------------------------------------------------------
// Profil
// -----------------------------------------------------------------------------

/** Mise à jour du profil par son propriétaire (RLS + droits par colonne). */
export async function mettreAJourProfil(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };

  const resultat = schemaProfil.safeParse({
    prenom: texte(formData, "prenom"),
    nom: texte(formData, "nom"),
    pseudo: texte(formData, "pseudo"),
    titre: texte(formData, "titre"),
    ville: texte(formData, "ville"),
    banniere_couleur: texte(formData, "banniere_couleur"),
    statut: texte(formData, "statut"),
    a_propos: texte(formData, "a_propos"),
    competences: texte(formData, "competences"),
    github_pseudo: texte(formData, "github_pseudo"),
    linkedin_url: texte(formData, "linkedin_url"),
    portfolio_url: texte(formData, "portfolio_url"),
    cv_url: texte(formData, "cv_url"),
    recherche_contrats: valeurs(formData, "recherche_contrats"),
    domaines: valeurs(formData, "domaines"),
    disponibilite: texte(formData, "disponibilite"),
    poste: texte(formData, "poste"),
    entreprise: texte(formData, "entreprise"),
    recrute: coche(formData, "recrute"),
  });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };
  const d = resultat.data;
  const estPro = d.statut === "en_poste";

  // Entreprise : trouvée par son nom ou créée (table en écriture service_role uniquement).
  let entrepriseId: string | null = null;
  if (estPro && d.entreprise) {
    const admin = creerClientAdmin();
    const { data: existante } = await admin
      .from("entreprises")
      .select("id")
      .ilike("nom", echapperIlike(d.entreprise))
      .limit(1)
      .maybeSingle();
    if (existante) entrepriseId = existante.id as string;
    else {
      const { data: creee } = await admin.from("entreprises").insert({ nom: d.entreprise }).select("id").single();
      entrepriseId = (creee?.id as string | undefined) ?? null;
    }
  }

  const { error } = await supabase
    .from("profils")
    .update({
      prenom: d.prenom,
      nom: d.nom,
      pseudo: d.pseudo,
      titre: d.titre,
      ville: d.ville,
      banniere_couleur: d.banniere_couleur,
      statut: d.statut,
      a_propos: d.a_propos,
      competences: d.competences,
      github_pseudo: d.github_pseudo,
      linkedin_url: d.linkedin_url,
      portfolio_url: d.portfolio_url,
      cv_url: d.cv_url,
      recherche_contrats: estPro ? [] : d.recherche_contrats,
      domaines: d.domaines,
      disponibilite: estPro ? null : d.disponibilite,
      poste: estPro ? d.poste : null,
      entreprise_id: entrepriseId,
      recrute: estPro ? d.recrute : false,
    })
    .eq("id", moiId);

  if (error) {
    if (error.code === "23505") return { ok: false, erreur: "Ce pseudo est déjà pris." };
    if (error.message.includes("école")) return { ok: false, erreur: "Seule ton école peut déclarer ton alternance." };
    return { ok: false, erreur: "Enregistrement impossible. Vérifie les champs." };
  }
  revalidatePath("/profil/modifier");
  revalidatePath(`/in/${d.pseudo}`);
  return { ok: true, message: "Profil enregistré." };
}

// -----------------------------------------------------------------------------
// Onglets (nom libre, ordre)
// -----------------------------------------------------------------------------

export async function creerOnglet(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const resultat = schemaOnglet.safeParse({ nom: texte(formData, "nom") });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };

  const { count } = await supabase.from("onglets").select("id", { count: "exact", head: true }).eq("profil_id", moiId);
  if ((count ?? 0) >= 12) return { ok: false, erreur: "12 onglets maximum." };

  const { error } = await supabase.from("onglets").insert({ profil_id: moiId, nom: resultat.data.nom, ordre: count ?? 0 });
  if (error) return { ok: false, erreur: "Création impossible." };
  await rafraichir(supabase, moiId);
  return { ok: true, message: "Onglet créé." };
}

export async function renommerOnglet(id: string, formData: FormData): Promise<void> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return;
  const resultat = schemaOnglet.safeParse({ nom: texte(formData, "nom") });
  if (!resultat.success) return;
  await supabase.from("onglets").update({ nom: resultat.data.nom }).eq("id", id).eq("profil_id", moiId);
  await rafraichir(supabase, moiId);
}

/** Monte (-1) ou descend (+1) un onglet : on renumérote proprement toute la liste. */
export async function deplacerOnglet(id: string, sens: -1 | 1): Promise<void> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return;
  const { data } = await supabase.from("onglets").select("id").eq("profil_id", moiId).order("ordre").order("created_at");
  const ids = (data ?? []).map((o) => o.id as string);
  const i = ids.indexOf(id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((oid, ordre) => supabase.from("onglets").update({ ordre }).eq("id", oid).eq("profil_id", moiId)));
  await rafraichir(supabase, moiId);
}

/** Supprime un onglet : ses projets reviennent dans « Tous » (on delete set null). */
export async function supprimerOnglet(id: string): Promise<void> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return;
  await supabase.from("onglets").delete().eq("id", id).eq("profil_id", moiId);
  await rafraichir(supabase, moiId);
}

// -----------------------------------------------------------------------------
// Expériences tech
// -----------------------------------------------------------------------------

function lireExperience(formData: FormData) {
  return schemaExperience.safeParse({
    titre: texte(formData, "titre"),
    organisation: texte(formData, "organisation"),
    type: texte(formData, "type"),
    debut: texte(formData, "debut"),
    fin: texte(formData, "fin"),
    stack: texte(formData, "stack"),
    description: texte(formData, "description"),
  });
}

/** Crée (sans id) ou modifie (avec id caché) une expérience. */
export async function enregistrerExperience(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const resultat = lireExperience(formData);
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };

  const id = texte(formData, "id");
  const { error } = id
    ? await supabase.from("experiences").update(resultat.data).eq("id", id).eq("profil_id", moiId)
    : await supabase.from("experiences").insert({ ...resultat.data, profil_id: moiId });
  if (error) return { ok: false, erreur: "Enregistrement impossible." };
  await rafraichir(supabase, moiId);
  return { ok: true, message: id ? "Expérience modifiée." : "Expérience ajoutée." };
}

export async function supprimerExperience(id: string): Promise<void> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return;
  await supabase.from("experiences").delete().eq("id", id).eq("profil_id", moiId);
  await rafraichir(supabase, moiId);
}

// -----------------------------------------------------------------------------
// Formations
// -----------------------------------------------------------------------------

/** Crée (sans id) ou modifie (avec id caché) une formation. */
export async function enregistrerFormation(_etat: ResultatAction | null, formData: FormData): Promise<ResultatAction> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return { ok: false, erreur: "Connexion requise." };
  const resultat = schemaFormation.safeParse({
    ecole_nom: texte(formData, "ecole_nom"),
    diplome: texte(formData, "diplome"),
    debut: texte(formData, "debut"),
    fin: texte(formData, "fin"),
  });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };

  const id = texte(formData, "id");
  const { error } = id
    ? await supabase.from("formations").update(resultat.data).eq("id", id).eq("profil_id", moiId)
    : await supabase.from("formations").insert({ ...resultat.data, profil_id: moiId });
  if (error) return { ok: false, erreur: "Enregistrement impossible." };
  await rafraichir(supabase, moiId);
  return { ok: true, message: id ? "Formation modifiée." : "Formation ajoutée." };
}

export async function supprimerFormation(id: string): Promise<void> {
  const { supabase, moiId } = await contexte();
  if (!moiId) return;
  await supabase.from("formations").delete().eq("id", id).eq("profil_id", moiId);
  await rafraichir(supabase, moiId);
}
