"use server";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { COMPTES_DEMO, CONNEXION_ACTIVE, estCompteDemo } from "@/lib/demo";

/**
 * Change de compte de démo (Léa l'étudiante, Karim le recruteur, Camille l'admin d'école).
 * La session n'est fermée que sur cet appareil (scope « local »), puis le serveur ouvre l'autre compte.
 */
export async function changerCompteDemo(formulaire: FormData) {
  const compte = formulaire.get("compte");
  if (CONNEXION_ACTIVE || typeof compte !== "string" || !estCompteDemo(compte)) redirect("/accueil");
  const motDePasse = process.env.DEMO_MOT_DE_PASSE;
  if (!motDePasse) redirect("/demo-indisponible");

  const supabase = await creerClientServeur();
  await supabase.auth.signOut({ scope: "local" });
  const { error } = await supabase.auth.signInWithPassword({ email: COMPTES_DEMO[compte].email, password: motDePasse });
  if (error) redirect("/demo-indisponible");
  redirect(COMPTES_DEMO[compte].accueil);
}
