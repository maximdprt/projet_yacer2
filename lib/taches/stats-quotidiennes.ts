import "server-only";
import { SITE_URL } from "@/lib/config";
import { alerterEquipe } from "@/lib/alertes";
import type { Gestionnaire } from "@/lib/taches/types";

/** Chiffres renvoyés par la fonction SQL stats_rat(). */
export type StatsRat = {
  projets_publies: number;
  projets_relus: number;
  delai_median_heures: number | null;
  portes_recommandation: number;
  portes_echange: number;
  portes_acceptees: number;
  conversations: number;
  taux_vraies_discussions: number | null;
  signatures: number;
  calcule_at: string;
};

/** Seuils de référence du RAT (cadrage, section 1). */
export const SEUILS_RAT = {
  delai_premier_conseil_heures_max: 72,
  portes_min: 1,
  taux_vraies_discussions_min: 0.5,
} as const;

/**
 * Récapitulatif du RAT en lignes de texte, comparé aux seuils :
 * un conseil en moins de 72 h, au moins 1 porte, au moins 50 % de vraies discussions.
 */
export function formaterStatsRat(s: StatsRat): string {
  const portes = s.portes_recommandation + s.portes_echange;
  const ok = (cond: boolean) => (cond ? "✅" : "❌");
  const delai = s.delai_median_heures;
  const taux = s.taux_vraies_discussions;
  return [
    "Voici les chiffres du RAT, calculés automatiquement (hors données de démo).",
    `Projets publiés : ${s.projets_publies} · projets relus : ${s.projets_relus}`,
    `${ok(delai !== null && delai < SEUILS_RAT.delai_premier_conseil_heures_max)} Délai médian avant le premier conseil : ${delai === null ? "—" : `${delai} h`} (seuil : moins de 72 h)`,
    `${ok(portes >= SEUILS_RAT.portes_min)} Portes ouvertes : ${portes} (${s.portes_recommandation} recommandations, ${s.portes_echange} échanges, ${s.portes_acceptees} acceptées) (seuil : au moins 1)`,
    `${ok(taux !== null && taux >= SEUILS_RAT.taux_vraies_discussions_min)} Vraies discussions : ${taux === null ? "—" : `${Math.round(taux * 100)} %`} sur ${s.conversations} conversations (seuil : au moins 50 %)`,
    `Alternances signées (preuves validées) : ${s.signatures}`,
  ].join("\n");
}

/** Tâche `stats_quotidiennes` (6 h UTC) : e-mail à l'équipe avec les chiffres du RAT. */
export const gestionnaireStatsQuotidiennes: Gestionnaire = {
  async executer(_tache, { admin }) {
    const { data, error } = await admin.rpc("stats_rat");
    if (error) throw new Error(`stats_rat impossible : ${error.message}`);
    await alerterEquipe("Chiffres du RAT du jour", formaterStatsRat(data as StatsRat), {
      texte: "Ouvrir l'app",
      url: `${SITE_URL}/fil`,
    });
    return "chiffres du RAT envoyés";
  },
};
