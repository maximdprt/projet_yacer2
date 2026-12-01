"use server";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";

/** Déconnexion : supprime la session puis renvoie vers l'accueil. */
export async function deconnexion() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/");
}

/** Met à jour la dernière activité du membre (au plus une fois par heure, côté SQL). */
export async function marquerActivite() {
  const supabase = await creerClientServeur();
  await supabase.rpc("marquer_activite");
}
