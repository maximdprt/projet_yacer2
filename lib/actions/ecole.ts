"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";

/** École administrée par le membre connecté (la base vérifie aussi les droits à chaque action). */
async function monEcole() {
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { supabase, ecole: null };
  const { data } = await supabase
    .from("ecole_admins")
    .select("ecoles(id, slug, demo)")
    .eq("profil_id", u.user.id)
    .limit(1)
    .maybeSingle();
  const ecole = (data?.ecoles as unknown as { id: string; slug: string; demo: boolean } | null) ?? null;
  return { supabase, ecole };
}

function rafraichir() {
  revalidatePath("/ecole", "layout");
}

/** Valide (ou refuse) une alternance déclarée par un élève. L'élève est prévenu s'il est validé. */
export async function validerAlternance(id: string, decision: boolean): Promise<ResultatAction> {
  if (!z.uuid().safeParse(id).success) return { ok: false, erreur: "Alternance invalide." };
  const { supabase, ecole } = await monEcole();
  if (!ecole) return { ok: false, erreur: "Action réservée aux admins de l'école." };
  const { error } = await supabase.rpc("valider_alternance", { p_id: id, decision });
  if (error) return { ok: false, erreur: "Action impossible." };
  rafraichir();
  return { ok: true, message: decision ? "Alternance validée." : "Alternance refusée." };
}

/** Certifie un élève (badge « Élève vérifié ») ou indique que ce n'est pas un élève. */
export async function certifierEleve(demandeId: string, decision: boolean): Promise<ResultatAction> {
  if (!z.uuid().safeParse(demandeId).success) return { ok: false, erreur: "Demande invalide." };
  const { supabase, ecole } = await monEcole();
  if (!ecole) return { ok: false, erreur: "Action réservée aux admins de l'école." };
  const { error } = await supabase.rpc("certifier_eleve", { p_demande: demandeId, decision });
  if (error) return { ok: false, erreur: "Action impossible." };
  rafraichir();
  return { ok: true, message: decision ? "Élève certifié." : "Demande refusée." };
}

/** Nouveau code d'invitation : l'ancien lien /rejoindre/… ne marche plus. */
export async function regenererCodeEcole(): Promise<ResultatAction<{ code: string }>> {
  const { supabase, ecole } = await monEcole();
  if (!ecole) return { ok: false, erreur: "Action réservée aux admins de l'école." };
  const { data, error } = await supabase.rpc("regenerer_code_ecole", { p_ecole: ecole.id });
  if (error || !data) return { ok: false, erreur: "Impossible de créer un nouveau lien." };
  revalidatePath("/ecole/inviter");
  return { ok: true, donnees: { code: data as string } };
}

const lienHttps = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Le logo doit être un lien qui commence par https://");

const schemaPageEcole = z.object({
  nom: z.string().trim().min(2, "Le nom doit faire au moins 2 caractères.").max(120),
  ville: z.string().trim().max(120),
  logo_url: lienHttps,
  description: z.string().trim().max(2000, "2 000 caractères maximum."),
  // Une formation par ligne.
  formations: z.string().max(3000),
});

/** Modifie la page publique de l'école (/ecoles/[slug]). */
export async function modifierPageEcole(entree: z.input<typeof schemaPageEcole>): Promise<ResultatAction> {
  const d = schemaPageEcole.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const { supabase, ecole } = await monEcole();
  if (!ecole) return { ok: false, erreur: "Action réservée aux admins de l'école." };
  if (ecole.demo) return { ok: false, erreur: "Page de démonstration : modification désactivée." };

  const formations = [...new Set(d.data.formations.split("\n").map((f) => f.trim()).filter(Boolean))].slice(0, 20);
  if (formations.some((f) => f.length > 120)) return { ok: false, erreur: "Une formation fait 120 caractères maximum." };

  const { error } = await supabase
    .from("ecoles")
    .update({
      nom: d.data.nom,
      ville: d.data.ville || null,
      // Champ vide : on garde le logo actuel (le logo de démo, par exemple).
      ...(d.data.logo_url ? { logo_url: d.data.logo_url } : {}),
      description: d.data.description || null,
      formations,
    })
    .eq("id", ecole.id);
  if (error) return { ok: false, erreur: "Enregistrement impossible." };
  rafraichir();
  revalidatePath(`/ecoles/${ecole.slug}`);
  return { ok: true, message: "Page de l'école enregistrée." };
}
