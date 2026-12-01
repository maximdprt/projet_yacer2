import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { suiteSure } from "@/lib/validation/profil";

/**
 * Après une connexion réussie : vers l'inscription si le profil n'existe pas
 * encore, sinon vers la page demandée (chemin interne uniquement).
 */
export async function destinationApresConnexion(supabase: SupabaseClient, suiteBrute: string | null) {
  const suite = suiteSure(suiteBrute);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return "/connexion?erreur=lien";
  const { data: profil } = await supabase.from("profils").select("id").eq("id", auth.user.id).maybeSingle();
  if (!profil) {
    // On garde les paramètres d'inscription (?profil=, ?code=) s'ils étaient dans la suite.
    return suite.startsWith("/inscription") ? suite : "/inscription";
  }
  return suite.startsWith("/inscription") ? "/fil" : suite;
}
