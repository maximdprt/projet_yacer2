import "server-only";
import * as React from "react";
import { render } from "@react-email/render";
import { APP_NAME, SITE_URL } from "@/lib/config";
import { GabaritEmail, type GabaritProps } from "@/lib/emails/gabarit";

/**
 * Contenu de chaque e-mail. Chaque e-mail aux membres découle d'une action humaine
 * (sauf le résumé quotidien choisi par le pro et la prévenance d'inactivité).
 * Les e-mails internes à l'équipe (alerte, chiffres du RAT, relance) passent par
 * construireEmailEquipe() et partent vers CONTACT_EMAIL.
 */
export type ModeleEmail =
  | "conseil"
  | "reponse"
  | "porte_recommandation"
  | "porte_echange"
  | "porte_acceptee"
  | "fiche_recap"
  | "message"
  | "preuve_validee"
  | "invitation"
  | "digest_pros"
  | "inactivite";

/** Données complémentaires préparées par le gestionnaire (fiche, digest, lien d'invitation). */
export type ContexteEmail = {
  /** Lien d'invitation (token_hash) pour le modèle « invitation ». */
  lienInvitation?: string;
  /** Lignes de la fiche récapitulative (après accord du junior uniquement). */
  fiche?: { libelle: string; valeur: string; lien?: string }[];
  /** Projets du digest quotidien. */
  projets?: { titre: string; url: string }[];
};

export type EmailConstruit = { sujet: string; html: string; texte: string };

const t = (v: unknown, defaut = "") => (typeof v === "string" && v.trim() ? v : defaut);

/** Construit sujet + HTML + texte brut pour un modèle donné. */
export async function construireEmail(
  modele: string,
  donnees: Record<string, unknown>,
  contexte: ContexteEmail = {},
): Promise<EmailConstruit> {
  const lienProjet = donnees.projet_id ? `${SITE_URL}/projet/${donnees.projet_id}` : `${SITE_URL}/fil`;
  const titreProjet = t(donnees.projet_titre, "ton projet");
  let sujet: string;
  let props: Omit<GabaritProps, "appName" | "gererUrl">;

  switch (modele as ModeleEmail) {
    case "conseil":
      sujet = `Nouveau conseil sur « ${titreProjet} »`;
      props = {
        phrase: `${t(donnees.auteur_nom, "Un membre")} a commenté ton projet « ${titreProjet} ».`,
        bouton: { texte: "Lire le conseil", url: lienProjet },
      };
      break;
    case "reponse":
      sujet = "Nouvelle réponse à ton commentaire";
      props = {
        phrase: `${t(donnees.auteur_nom, "Un membre")} a répondu à ton commentaire sur « ${titreProjet} ».`,
        bouton: { texte: "Voir la réponse", url: lienProjet },
      };
      break;
    case "porte_recommandation":
      sujet = "Un pro veut te recommander";
      props = {
        phrase: `${t(donnees.pro_nom, "Un pro")} souhaite te recommander après avoir relu « ${titreProjet} ». Rien n'est transmis sans ton accord : c'est toi qui décides.`,
        bouton: { texte: "Voir la demande", url: `${SITE_URL}/demandes` },
      };
      break;
    case "porte_echange":
      sujet = "Un pro te propose un échange";
      props = {
        phrase: `${t(donnees.pro_nom, "Un pro")} te propose un échange après avoir relu « ${titreProjet} ». Choisis un créneau dans ta messagerie.`,
        bouton: { texte: "Choisir un créneau", url: `${SITE_URL}/messagerie` },
      };
      break;
    case "porte_acceptee":
      sujet = "Ta porte a été acceptée";
      props = {
        phrase: `${t(donnees.junior_nom, "Le junior")} a accepté ta ${donnees.porte_type === "echange" ? "proposition d'échange" : "recommandation"} pour « ${titreProjet} ».`,
        bouton: { texte: "Voir", url: lienProjet },
      };
      break;
    case "fiche_recap":
      sujet = "Fiche récapitulative à transmettre à ton équipe recrutement";
      props = {
        phrase:
          "Le junior a accepté que tu transmettes son profil à ton équipe recrutement. Voici sa fiche récapitulative. Il peut retirer son accord à tout moment : merci de ne pas la diffuser au-delà de cette finalité.",
        bouton: { texte: "Voir le projet relu", url: lienProjet },
        details: contexte.fiche,
      };
      break;
    case "message":
      sujet = `Nouveau message de ${t(donnees.auteur_nom, "un membre")}`;
      props = {
        phrase: `${t(donnees.auteur_nom, "Un membre")} t'a envoyé un message dans ta messagerie.`,
        bouton: {
          texte: "Lire le message",
          url: donnees.conversation_id ? `${SITE_URL}/messagerie/${donnees.conversation_id}` : `${SITE_URL}/messagerie`,
        },
      };
      break;
    case "preuve_validee":
      sujet = "Ton alternance est validée";
      props = {
        phrase: `Ton école a validé ton alternance${donnees.entreprise_nom ? ` chez ${donnees.entreprise_nom}` : ""}. Félicitations ! Tu peux choisir de l'annoncer, ou non, dans le fil.`,
        bouton: { texte: "Choisir", url: `${SITE_URL}/notifications` },
      };
      break;
    case "invitation":
      sujet = `${t(donnees.prenom, "Bonjour")}, tu es invité·e à relire des projets de juniors`;
      props = {
        phrase: `Comme convenu avec l'équipe, voici ton invitation sur ${APP_NAME} : des juniors y publient leurs projets et attendent la relecture d'un pro. Ton profil Pro vérifié est prêt${donnees.entreprise ? ` (${donnees.entreprise})` : ""}.`,
        bouton: { texte: "Activer mon compte", url: contexte.lienInvitation ?? `${SITE_URL}/connexion` },
        sansLienGestion: true,
      };
      break;
    case "digest_pros":
      sujet = "Nouveaux projets dans tes domaines";
      props = {
        phrase: `${contexte.projets?.length ?? 0} nouveau(x) projet(s) attendent une relecture dans tes domaines, du plus récent au plus ancien.`,
        bouton: { texte: "Ouvrir le fil", url: `${SITE_URL}/fil` },
        details: (contexte.projets ?? []).map((p) => ({ libelle: "Projet", valeur: p.titre, lien: p.url })),
      };
      break;
    case "inactivite":
      sujet = "Ton compte va être supprimé faute d'activité";
      props = {
        phrase: `Tu ne t'es pas connecté·e depuis 2 ans. Sans connexion de ta part, ton compte et tes données seront supprimés le ${t(donnees.date_suppression, "dans 30 jours")}. Il suffit de te connecter pour le garder.`,
        bouton: { texte: "Garder mon compte", url: `${SITE_URL}/connexion` },
      };
      break;
    default:
      throw new Error(`Modèle d'e-mail inconnu : ${modele}`);
  }

  const gererUrl = `${SITE_URL}/reglages`;
  const element = <GabaritEmail appName={APP_NAME} gererUrl={gererUrl} {...props} />;
  const html = await render(element);
  const texte = await render(element, { plainText: true });
  return { sujet: `${APP_NAME} · ${sujet}`, html, texte };
}

/**
 * E-mail interne à l'équipe (alertes, chiffres du RAT, relances), envoyé à CONTACT_EMAIL.
 * `texte` : la première ligne sert de phrase, les suivantes sont affichées telles quelles.
 */
export async function construireEmailEquipe(
  sujet: string,
  texte: string,
  bouton: { texte: string; url: string } = { texte: "Ouvrir l'app", url: `${SITE_URL}/fil` },
): Promise<EmailConstruit> {
  const [phrase = sujet, ...lignes] = texte.split(/\r?\n/).map((l) => l.trimEnd());
  const element = (
    <GabaritEmail
      appName={APP_NAME}
      gererUrl={`${SITE_URL}/reglages`}
      phrase={phrase}
      lignes={lignes.filter((l) => l.length > 0)}
      bouton={bouton}
      sansLienGestion
    />
  );
  const html = await render(element);
  const texteBrut = await render(element, { plainText: true });
  return { sujet: `${APP_NAME} · Équipe · ${sujet}`, html, texte: texteBrut };
}
