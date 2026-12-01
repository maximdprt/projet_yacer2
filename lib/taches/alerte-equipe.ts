import "server-only";
import { SITE_URL } from "@/lib/config";
import { envoyerAlerteDiscord } from "@/lib/discord";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `alerte_equipe` : message sur Discord #alertes.
 * Uniquement des identifiants techniques et des liens (règle L1.9) :
 * jamais la raison d'un signalement, jamais un nom ni une adresse.
 */
export const gestionnaireAlerteEquipe: Gestionnaire = {
  async executer(tache) {
    const d = tache.donnees;
    let message: string;

    switch (d.genre) {
      case "signalement": {
        const lien = d.cible_type === "projet" ? ` · ${SITE_URL}/p/${d.cible_id}` : "";
        message =
          `🚩 Nouveau signalement (${d.cible_type}, id ${d.cible_id})${lien}\n` +
          `À traiter : \`npm run admin -- traiter-signalement ${d.signalement_id}\``;
        break;
      }
      case "echec_tache":
        message = `⚠️ Tâche en échec après 5 tentatives : type ${d.type_tache}, id ${d.tache_id}.\nDernière erreur : ${String(d.erreur ?? "").slice(0, 300)}`;
        break;
      default:
        message = String(d.message ?? "Alerte sans message.");
    }

    await envoyerAlerteDiscord(message);
    return "alerte envoyée";
  },
};
