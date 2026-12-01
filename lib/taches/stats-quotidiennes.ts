import "server-only";
import { envoyerAlerteDiscord } from "@/lib/discord";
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

/**
 * Message récapitulatif du RAT, avec les seuils de référence :
 * un conseil en moins de 72 h, au moins 1 porte ouverte, au moins 50 % de vraies discussions.
 */
export function formaterStatsRat(s: StatsRat, titre = "📊 Chiffres du RAT"): string {
  const portes = s.portes_recommandation + s.portes_echange;
  const ok = (cond: boolean) => (cond ? "✅" : "❌");
  const delai = s.delai_median_heures;
  const taux = s.taux_vraies_discussions;
  return [
    `**${titre}**`,
    `Projets publiés : ${s.projets_publies} · relus : ${s.projets_relus}`,
    `${ok(delai !== null && delai < 72)} Délai médian avant le premier conseil : ${delai === null ? "—" : `${delai} h`} (seuil < 72 h)`,
    `${ok(portes >= 1)} Portes ouvertes : ${portes} (${s.portes_recommandation} recommandations, ${s.portes_echange} échanges, ${s.portes_acceptees} acceptées) (seuil ≥ 1)`,
    `${ok(taux !== null && taux >= 0.5)} Vraies discussions : ${taux === null ? "—" : `${Math.round(taux * 100)} %`} sur ${s.conversations} conversations (seuil ≥ 50 %)`,
    `Alternances signées : ${s.signatures}`,
  ].join("\n");
}

/** Tâche `stats_quotidiennes` (6 h UTC) : chiffres du RAT postés sur Discord. */
export const gestionnaireStatsQuotidiennes: Gestionnaire = {
  async executer(_tache, { admin }) {
    const { data, error } = await admin.rpc("stats_rat");
    if (error) throw new Error(`stats_rat impossible : ${error.message}`);
    await envoyerAlerteDiscord(formaterStatsRat(data as StatsRat, "📊 Chiffres du RAT (quotidien)"));
    return "stats postées";
  },
};
