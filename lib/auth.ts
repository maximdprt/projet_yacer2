import "server-only";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { MonProfil } from "@/lib/types";

/** Utilisateur Supabase connecté (ou null). getUser() vérifie le jeton côté Supabase. */
export async function getUtilisateur() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

/** Mon profil complet (ou null si pas connecté ou inscription non terminée). */
export async function getMonProfil(): Promise<MonProfil | null> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase.rpc("mon_profil").maybeSingle();
  return (data as MonProfil | null) ?? null;
}

/**
 * Exige un membre inscrit : redirige vers /connexion (pas connecté)
 * ou /inscription (connecté mais profil pas encore créé).
 */
export async function exigerProfil(): Promise<MonProfil> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/connexion");
  const { data } = await supabase.rpc("mon_profil").maybeSingle();
  if (!data) redirect("/inscription");
  return data as MonProfil;
}

/** L'utilisateur connecté est-il administrateur d'une école ? Renvoie l'id de l'école. */
export async function getEcoleAdministree(): Promise<string | null> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from("ecole_admins")
    .select("ecole_id")
    .eq("profil_id", auth.user.id)
    .limit(1)
    .maybeSingle();
  return (data?.ecole_id as string | undefined) ?? null;
}
