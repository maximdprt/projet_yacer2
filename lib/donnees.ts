import "server-only";
import { cache } from "react";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Secteur } from "@/lib/types";

/** Les 8 secteurs (ordre des tuiles d'Explorer). */
export const getSecteurs = cache(async (): Promise<Secteur[]> => {
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("secteurs").select("code, nom, voisins, ordre").order("ordre");
  return (data as Secteur[]) ?? [];
});

export async function getNomsSecteurs(): Promise<Record<string, string>> {
  return Object.fromEntries((await getSecteurs()).map((s) => [s.code, s.nom]));
}

/** Filtres du fil lus dans l'adresse (?onglet=&secteurs=&ville=&lat=&lng=&rayon=). */
export function lireFiltresFil(p: Record<string, string | string[] | undefined>) {
  const texte = (cle: string) => (typeof p[cle] === "string" ? (p[cle] as string) : undefined);
  const lat = texte("lat") ? Number(texte("lat")) : null;
  const lng = texte("lng") ? Number(texte("lng")) : null;
  const rayon = texte("rayon") ? Number(texte("rayon")) : null;
  const avecLieu = lat !== null && lng !== null && rayon !== null && !Number.isNaN(lat) && !Number.isNaN(lng);
  return {
    onglet: texte("onglet") === "abonnements" ? ("abonnements" as const) : ("decouvrir" as const),
    secteurs: (texte("secteurs") ?? "").split(",").filter(Boolean),
    lat: avecLieu ? lat : null,
    lng: avecLieu ? lng : null,
    rayon: avecLieu ? rayon : null,
    ville: texte("ville") ?? null,
  };
}
