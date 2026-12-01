"use server";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SITE_URL } from "@/lib/config";
import { premiereErreur, schemaConnexion, suiteSure } from "@/lib/validation/profil";
import type { ResultatAction } from "@/lib/types";

/**
 * Connexion par lien magique (Supabase Auth, sans mot de passe stocké).
 * L'e-mail part par le serveur d'envoi Gmail configuré dans Supabase Auth.
 */
export async function envoyerLienMagique(
  _etat: ResultatAction | null,
  formData: FormData,
): Promise<ResultatAction> {
  const resultat = schemaConnexion.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    suite: String(formData.get("suite") ?? ""),
  });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };

  const suite = suiteSure(resultat.data.suite);
  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.signInWithOtp({
    email: resultat.data.email,
    options: {
      emailRedirectTo: `${SITE_URL}/auth/callback?suite=${encodeURIComponent(suite)}`,
      shouldCreateUser: true,
    },
  });
  if (error) {
    // Message générique : on ne révèle pas si l'adresse existe.
    return { ok: false, erreur: "Impossible d'envoyer le lien pour le moment. Réessaie dans une minute." };
  }
  return { ok: true, message: "Vérifie ta boîte mail : un lien de connexion vient de t'être envoyé." };
}
