"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { CONNEXION_ACTIVE } from "@/lib/demo";
import type { ResultatAction } from "@/lib/types";

const MESSAGE_DEMO = "Compte de démonstration partagé : ce réglage ne peut pas être modifié.";

const schemaReglage = z.object({
  champ: z.enum(["lecture_auto", "visible_recruteurs", "afficher_en_ligne"]),
  valeur: z.boolean(),
});

/** Interrupteurs des réglages : lecture automatique, visible des recruteurs, statut en ligne affiché. */
export async function changerReglage(entree: z.input<typeof schemaReglage>): Promise<ResultatAction> {
  const d = schemaReglage.safeParse(entree);
  if (!d.success) return { ok: false, erreur: "Réglage invalide." };
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { error } = await supabase.from("profils").update({ [d.data.champ]: d.data.valeur }).eq("id", u.user.id);
  if (error) return { ok: false, erreur: error.message.includes("démonstration") ? MESSAGE_DEMO : "Réglage non enregistré." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * RGPD : suppression de mon compte. On vide d'abord mes dossiers du Storage (médias, CV, preuves),
 * puis la fonction SQL supprime le compte et toutes ses données en cascade.
 * La base refuse pour les comptes de démo (migration 8).
 */
export async function supprimerMonCompte(): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, erreur: "Connexion requise." };
  const { data: profil } = await supabase.from("profils").select("demo").eq("id", u.user.id).maybeSingle();
  if (profil?.demo) return { ok: false, erreur: "Compte de démonstration partagé : il ne peut pas être supprimé." };

  for (const bucket of ["medias", "cv", "preuves"]) {
    const { data: fichiers } = await supabase.storage.from(bucket).list(u.user.id, { limit: 1000 });
    if (fichiers?.length) await supabase.storage.from(bucket).remove(fichiers.map((f) => `${u.user!.id}/${f.name}`));
  }
  const { error } = await supabase.rpc("supprimer_mon_compte");
  if (error) return { ok: false, erreur: "Suppression impossible. Réessaie plus tard." };
  await supabase.auth.signOut({ scope: "local" });
  redirect(CONNEXION_ACTIVE ? "/connexion" : "/accueil");
}
