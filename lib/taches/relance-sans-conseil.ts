import "server-only";
import { SITE_URL } from "@/lib/config";
import { envoyerAlerteDiscord } from "@/lib/discord";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `relance_sans_conseil` (toutes les heures) : alerte Discord pour chaque
 * projet resté sans conseil depuis 48 h. La fenêtre [48 h ; 49 h[ correspond à la
 * cadence horaire : chaque projet n'est signalé qu'une fois.
 * Aucun e-mail automatique aux pros : l'équipe relance un pro à la main.
 */
export const gestionnaireRelanceSansConseil: Gestionnaire = {
  async executer(_tache, { admin, maintenant }) {
    const h = 3600 * 1000;
    const { data, error } = await admin
      .from("projets")
      .select("id")
      .eq("demo", false)
      .is("premier_conseil_at", null)
      .lte("created_at", new Date(maintenant.getTime() - 48 * h).toISOString())
      .gt("created_at", new Date(maintenant.getTime() - 49 * h).toISOString());
    if (error) throw new Error(`Lecture des projets impossible : ${error.message}`);

    for (const projet of data ?? []) {
      await envoyerAlerteDiscord(`⏰ Projet sans conseil depuis 48 h : ${SITE_URL}/p/${projet.id} — à relancer auprès d'un pro.`);
    }
    return `${data?.length ?? 0} projet(s) signalé(s)`;
  },
};
