import "server-only";
import { SITE_URL } from "@/lib/config";
import { alerterEquipe } from "@/lib/alertes";
import type { ContexteTache, Gestionnaire } from "@/lib/taches/types";

/** Lien vers la cible d'un signalement, quand elle a une page dans l'app. */
async function lienCible(ctx: ContexteTache, type: string, id: string): Promise<string | null> {
  const { admin } = ctx;
  if (type === "projet") return `${SITE_URL}/projet/${id}`;
  if (type === "profil") {
    const { data } = await admin.from("profils").select("pseudo").eq("id", id).maybeSingle();
    return data ? `${SITE_URL}/in/${data.pseudo}` : null;
  }
  if (type === "commentaire") {
    const { data } = await admin.from("commentaires").select("projet_id").eq("id", id).maybeSingle();
    return data ? `${SITE_URL}/projet/${data.projet_id}#commentaires` : null;
  }
  return null; // messages et conversations : pas de page publique
}

/**
 * Tâche `alerte_equipe` : e-mail à l'équipe (CONTACT_EMAIL).
 *  - « signalement » : chaque signalement part en alerte (DSA, règle 15) ;
 *  - « echec_tache » : une tâche a échoué 5 fois ;
 *  - sinon : message libre (donnees.sujet, donnees.message).
 */
export const gestionnaireAlerteEquipe: Gestionnaire = {
  async executer(tache, ctx) {
    const d = tache.donnees;

    switch (d.genre) {
      case "signalement": {
        const { data: s } = await ctx.admin
          .from("signalements")
          .select("raison, statut")
          .eq("id", String(d.signalement_id ?? ""))
          .maybeSingle();
        if (s?.statut === "traite") return "signalement déjà traité";
        const lien = await lienCible(ctx, String(d.cible_type), String(d.cible_id));
        await alerterEquipe(
          `Nouveau signalement (${d.cible_type})`,
          [
            `Un membre a signalé un contenu de type « ${d.cible_type} ».`,
            `Identifiant de la cible : ${d.cible_id}`,
            lien ? `Lien : ${lien}` : "Pas de page publique pour cette cible (message ou conversation).",
            s?.raison ? `Raison donnée : ${String(s.raison).slice(0, 1000)}` : "",
            `À traiter : npm run admin -- traiter-signalement ${d.signalement_id}`,
          ].join("\n"),
          lien ? { texte: "Voir le contenu", url: lien } : undefined,
        );
        return "alerte signalement envoyée";
      }
      case "echec_tache":
        await alerterEquipe(
          `Tâche en échec (${d.type_tache})`,
          [
            "Une tâche a échoué après 5 tentatives et ne sera plus retentée.",
            `Type : ${d.type_tache} · identifiant : ${d.tache_id}`,
            `Dernière erreur : ${String(d.erreur ?? "").slice(0, 300)}`,
            "À examiner dans la table « taches » (tableau de bord Supabase).",
          ].join("\n"),
        );
        return "alerte échec envoyée";
      default:
        await alerterEquipe(String(d.sujet ?? "Alerte"), String(d.message ?? "Alerte sans message."));
        return "alerte envoyée";
    }
  },
};
