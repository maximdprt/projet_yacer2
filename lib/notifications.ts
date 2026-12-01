import type { Notification } from "@/lib/types";

/** Onglets de la page Notifications (comme LinkedIn : Tout, Mes posts, Mentions…). */
export const ONGLETS_NOTIFICATIONS = [
  { valeur: "tout", libelle: "Tout", types: null },
  { valeur: "projets", libelle: "Mes projets", types: ["conseil", "reponse", "like", "republication"] },
  {
    valeur: "recommandations",
    libelle: "Recommandations",
    types: ["porte_recommandation", "porte_echange", "porte_acceptee", "transmission_retiree", "preuve_validee"],
  },
] as const;

export type OngletNotifications = (typeof ONGLETS_NOTIFICATIONS)[number]["valeur"];

/** Lit une valeur texte dans les données d'une notification (ou une valeur de secours). */
function texte(donnees: Record<string, unknown>, cle: string, secours = ""): string {
  const v = donnees[cle];
  return typeof v === "string" && v.length > 0 ? v : secours;
}

/**
 * Texte court et lien d'une notification, à partir de son type et de ses données
 * (créées par les triggers SQL : auteur_nom, projet_titre, projet_id, porte_id…).
 */
export function decrireNotification(n: Notification): { texte: string; lien: string } {
  const d = n.donnees ?? {};
  const projet = texte(d, "projet_titre", "ton projet");
  const lienProjet = d.projet_id ? `/projet/${texte(d, "projet_id")}` : "/fil";

  switch (n.type) {
    case "conseil":
      return {
        texte: `${texte(d, "auteur_nom", "Un membre")} a laissé un conseil sur « ${projet} ».`,
        lien: d.commentaire_id ? `${lienProjet}#commentaire-${texte(d, "commentaire_id")}` : lienProjet,
      };
    case "reponse":
      return {
        texte: `${texte(d, "auteur_nom", "Un membre")} a répondu à ton commentaire sur « ${projet} ».`,
        lien: d.commentaire_id ? `${lienProjet}#commentaire-${texte(d, "commentaire_id")}` : lienProjet,
      };
    case "like":
      return {
        texte: `${texte(d, "auteur_nom", "Un membre")} aime « ${projet} ».`,
        lien: lienProjet,
      };
    case "republication":
      return {
        texte: `${texte(d, "auteur_nom", "Un membre")} a republié « ${projet} ».`,
        lien: lienProjet,
      };
    case "porte_recommandation":
      return {
        texte: `${texte(d, "pro_nom", "Un pro")} veut te recommander après avoir relu « ${projet} ». À toi de décider.`,
        lien: "/demandes",
      };
    case "porte_echange":
      return {
        texte: `${texte(d, "pro_nom", "Un pro")} te propose un échange à propos de « ${projet} ».`,
        lien: "/demandes",
      };
    case "porte_acceptee":
      return {
        texte: `${texte(d, "junior_nom", "Le junior")} a accepté ta ${d.porte_type === "echange" ? "proposition d'échange" : "recommandation"}.`,
        lien: lienProjet,
      };
    case "transmission_retiree":
      return {
        texte: `${texte(d, "junior_nom", "Le junior")} a retiré son accord de transmission. Ne transmets plus son profil.`,
        lien: "/notifications",
      };
    case "message":
      return {
        texte: `${texte(d, "auteur_nom", "Un membre")} t'a écrit un premier message.`,
        lien: d.conversation_id ? `/messagerie/${texte(d, "conversation_id")}` : "/messagerie",
      };
    case "preuve_validee":
      return {
        texte: `Ton école a validé ton alternance chez ${texte(d, "entreprise_nom", "ton entreprise")}. Félicitations !`,
        lien: "/notifications",
      };
    case "inactivite":
      return {
        texte: `Ton compte est inactif depuis 2 ans. Il sera supprimé le ${texte(d, "date_suppression", "dans 30 jours")} si tu ne te reconnectes pas.`,
        lien: "/reglages",
      };
    default:
      return { texte: "Nouvelle notification.", lien: "/notifications" };
  }
}
