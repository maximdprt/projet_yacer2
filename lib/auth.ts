import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { COLONNES_PROFIL, type Profil } from "@/lib/types";
import { CONNEXION_ACTIVE } from "@/lib/demo";

/** Profil du membre connecté, ou null. Mis en cache pendant le rendu d'une requête. */
export const getMoi = cache(async (): Promise<Profil | null> => {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profil } = await supabase.from("profils").select(COLONNES_PROFIL).eq("id", data.user.id).maybeSingle();
  return (profil as Profil | null) ?? null;
});

/** Exige un membre connecté (sinon /connexion, ou la page d'explication de la démo). */
export async function exigerMoi(): Promise<Profil> {
  const moi = await getMoi();
  if (!moi) redirect(CONNEXION_ACTIVE ? "/connexion" : "/demo-indisponible");
  return moi;
}

/** École administrée par le membre connecté (ou null). */
export const getEcoleAdministree = cache(async (moiId: string) => {
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("ecole_admins").select("ecole_id, ecoles(id, slug, nom)").eq("profil_id", moiId).limit(1).maybeSingle();
  return (data?.ecoles as unknown as { id: string; slug: string; nom: string } | null) ?? null;
});

/** Page d'accueil selon le type de compte. */
export function accueilDe(moi: Pick<Profil, "type">) {
  return moi.type === "entreprise_admin" ? "/entreprise" : moi.type === "ecole_admin" ? "/ecole" : "/accueil";
}
