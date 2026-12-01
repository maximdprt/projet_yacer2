"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getEcoleAdministree } from "@/lib/auth";
import type { ResultatAction } from "@/lib/types";

const schemaPreuve = z.object({
  etudiantId: z.string().uuid("Choisis un élève."),
  entrepriseNom: z.string().trim().min(1, "Indique l'entreprise.").max(120, "Nom d'entreprise trop long."),
  dateDebut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de début invalide."),
  fichierChemin: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/i, "Fichier invalide."),
});

/**
 * Enregistre une preuve de signature après l'envoi du PDF dans le bucket privé.
 * La RLS vérifie que je suis admin de l'école et que l'élève y est rattaché.
 */
export async function deposerPreuve(entree: z.input<typeof schemaPreuve>): Promise<ResultatAction> {
  const parse = schemaPreuve.safeParse(entree);
  if (!parse.success) return { ok: false, erreur: parse.error.issues[0]?.message ?? "Données invalides." };
  const { etudiantId, entrepriseNom, dateDebut, fichierChemin } = parse.data;

  const ecoleId = await getEcoleAdministree();
  if (!ecoleId) return { ok: false, erreur: "Accès réservé aux administrateurs d'école." };
  // Le chemin doit suivre <ecole_id>/<etudiant_id>/<fichier>.pdf (politiques du bucket).
  if (!fichierChemin.startsWith(`${ecoleId}/${etudiantId}/`)) {
    return { ok: false, erreur: "Chemin de fichier incohérent." };
  }

  const supabase = await creerClientServeur();
  const { error } = await supabase.from("preuves").insert({
    etudiant_id: etudiantId,
    ecole_id: ecoleId,
    entreprise_nom: entrepriseNom,
    date_debut: dateDebut,
    fichier_chemin: fichierChemin,
  });
  if (error) {
    // Le fichier déjà envoyé est retiré pour ne rien stocker inutilement.
    await supabase.storage.from("preuves").remove([fichierChemin]);
    return { ok: false, erreur: "Impossible d'enregistrer la preuve (élève hors de ton école ?)." };
  }

  revalidatePath("/ecole/preuves");
  revalidatePath("/ecole");
  return { ok: true, message: "Preuve déposée. Elle attend ta validation." };
}

/** Valide (l'élève passe « en alternance ») ou refuse une preuve. */
export async function validerPreuve(preuveId: string, valider: boolean): Promise<ResultatAction> {
  const parse = z.string().uuid().safeParse(preuveId);
  if (!parse.success) return { ok: false, erreur: "Preuve invalide." };
  const supabase = await creerClientServeur();
  const { error } = await supabase.rpc("valider_preuve", { p_preuve: parse.data, p_valider: valider });
  if (error) {
    return { ok: false, erreur: error.message.includes("déjà été traitée") ? "Cette preuve a déjà été traitée." : "Action impossible." };
  }
  revalidatePath("/ecole/preuves");
  revalidatePath("/ecole");
  return { ok: true, message: valider ? "Alternance validée." : "Preuve refusée." };
}

/** Lien de consultation du PDF : URL signée valable 60 secondes (bucket privé). */
export async function lienPreuve(preuveId: string): Promise<ResultatAction<string>> {
  const parse = z.string().uuid().safeParse(preuveId);
  if (!parse.success) return { ok: false, erreur: "Preuve invalide." };
  const supabase = await creerClientServeur();
  const { data: preuve } = await supabase.from("preuves").select("fichier_chemin").eq("id", parse.data).maybeSingle();
  if (!preuve?.fichier_chemin) return { ok: false, erreur: "Fichier indisponible (supprimé après 12 mois ?)." };
  const { data, error } = await supabase.storage.from("preuves").createSignedUrl(preuve.fichier_chemin as string, 60);
  if (error || !data) return { ok: false, erreur: "Lien indisponible pour le moment." };
  return { ok: true, donnees: data.signedUrl };
}
