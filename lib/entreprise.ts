import "server-only";
import { cache } from "react";
import { getMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Entreprise, Profil } from "@/lib/types";

/** Colonnes d'une offre affichées dans l'espace entreprise. */
export const COLONNES_OFFRE =
  "id, entreprise_id, auteur_id, titre, type, secteur, commune_insee, commune_nom, code_postal, departement, region, lat, lng, " +
  "mode, duree_mois, debut, niveau, description, technologies, statut, demo, created_at";

/**
 * Le recruteur connecté et son entreprise, ou null si le membre n'est pas recruteur.
 * Mis en cache pendant le rendu d'une requête (gabarit + page).
 */
export const getEspaceEntreprise = cache(async (): Promise<{ moi: Profil; entreprise: Entreprise } | null> => {
  const moi = await getMoi();
  if (!moi?.entreprise_id) return null;
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("entreprises")
    .select("id, slug, nom, logo_url, description, site, secteurs, villes, demo")
    .eq("id", moi.entreprise_id)
    .maybeSingle();
  if (!data) return null;
  return { moi, entreprise: data as Entreprise };
});
