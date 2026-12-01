import "server-only";
import { cache } from "react";
import { getEcoleAdministree, getMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Ecole, Profil } from "@/lib/types";

/** Espace école : le membre connecté et l'école qu'il administre (ou null s'il n'est pas admin). */
export const getEspaceEcole = cache(async (): Promise<{ moi: Profil; ecole: Ecole } | null> => {
  const moi = await getMoi();
  if (!moi) return null;
  const administree = await getEcoleAdministree(moi.id);
  if (!administree) return null;
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("ecoles")
    .select("id, slug, nom, ville, logo_url, description, formations, demo")
    .eq("id", administree.id)
    .maybeSingle();
  if (!data) return null;
  return { moi, ecole: data as Ecole };
});

/** Une ligne de eleves_ecole() : des NOMBRES de messages et de candidatures, jamais leur contenu. */
export type EleveEcole = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  avatar_url: string | null;
  formation: string | null;
  secteur: string | null;
  commune_nom: string | null;
  eleve_verifie: boolean;
  nb_recos: number;
  msg_recruteurs: number;
  msg_recruteurs_30j: number;
  candidatures: number;
  entretiens: number;
  statut: StatutEleve;
  entreprise_alternance: string | null;
};

export type StatutEleve = "alternance_validee" | "alternance_sans_preuve" | "entretien" | "en_recherche" | "a_accompagner";

export const LIBELLE_STATUT_ELEVE: Record<StatutEleve, string> = {
  alternance_validee: "Alternance · preuve validée",
  alternance_sans_preuve: "Alternance · sans preuve",
  entretien: "Entretien en cours",
  en_recherche: "En recherche",
  a_accompagner: "À accompagner",
};

/** Filtres du tableau des élèves (valeurs acceptées par eleves_ecole). */
export const FILTRES_ELEVES = [
  { valeur: "tous", libelle: "Tous" },
  { valeur: "en_recherche", libelle: "En recherche" },
  { valeur: "alternance", libelle: "Alternance trouvée" },
  { valeur: "a_accompagner", libelle: "À accompagner" },
] as const;

export type FiltreEleves = (typeof FILTRES_ELEVES)[number]["valeur"];

export function lireFiltreEleves(valeur: string | string[] | undefined): FiltreEleves {
  return FILTRES_ELEVES.some((f) => f.valeur === valeur) ? (valeur as FiltreEleves) : "tous";
}

/** Les 5 chiffres du tableau de bord (stats_ecole). */
export type StatsEcole = {
  inscrits: number;
  verifies: number;
  recos: number;
  recos_mois: number;
  msg_recruteurs: number;
  candidatures: number;
  entretiens: number;
  alternances: number;
  taux_placement: number;
  a_valider: number;
};

/** Formation choisie dans l'adresse (?formation=), seulement si elle existe dans l'école. */
export function lireFormation(ecole: Ecole, valeur: string | string[] | undefined): string | null {
  return typeof valeur === "string" && ecole.formations.includes(valeur) ? valeur : null;
}

/** « 2026-2027 » : l'année scolaire en cours (elle commence en septembre). */
export function anneeScolaire(maintenant = new Date()): string {
  const annee = maintenant.getFullYear();
  return maintenant.getMonth() >= 8 ? `${annee}-${annee + 1}` : `${annee - 1}-${annee}`;
}
