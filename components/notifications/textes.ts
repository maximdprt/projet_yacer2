// Phrase et lien de chaque type de notification (section 5.9).
import { LIBELLE_STATUT_CANDIDATURE } from "@/lib/format";
import type { Auteur, StatutCandidature } from "@/lib/types";

export type TypeNotification =
  | "jaime"
  | "commentaire"
  | "reponse"
  | "abonnement"
  | "recommandation"
  | "message"
  | "candidature"
  | "nouvelle_candidature"
  | "nouveau_post"
  | "eleve_verifie"
  | "alternance_validee";

export type Notification = {
  id: string;
  type: TypeNotification;
  acteur_id: string | null;
  ref_id: string | null;
  detail: string | null;
  lu: boolean;
  created_at: string;
  acteur: Auteur | null;
};

export const COLONNES_NOTIFICATION = "id, type, acteur_id, ref_id, detail, lu, created_at";

/** Types affichés dans chaque onglet. */
export const TYPES_ONGLET: Record<"recommandations" | "candidatures", TypeNotification[]> = {
  recommandations: ["recommandation"],
  candidatures: ["candidature", "nouvelle_candidature"],
};

/** Ce que dit la notification : { qui (en gras), quoi, citation facultative }. */
export function texteNotification(n: Notification): { qui: string | null; quoi: string; citation: string | null } {
  const qui = n.acteur ? `${n.acteur.prenom} ${n.acteur.nom}` : null;
  switch (n.type) {
    case "jaime":
      return { qui, quoi: "aime ton post", citation: null };
    case "commentaire":
      return { qui, quoi: "a commenté ton post", citation: n.detail };
    case "reponse":
      return { qui, quoi: "a répondu à ton commentaire", citation: n.detail };
    case "abonnement":
      return { qui, quoi: "s'est abonné à ton profil", citation: null };
    case "recommandation":
      return { qui, quoi: "te recommande", citation: n.detail };
    case "message":
      return { qui, quoi: "t'a écrit", citation: n.detail };
    case "candidature": {
      const statut = LIBELLE_STATUT_CANDIDATURE[n.detail as StatutCandidature] ?? n.detail ?? "mise à jour";
      return { qui: null, quoi: `Ta candidature est passée à « ${statut} »${qui ? ` (${qui})` : ""}`, citation: null };
    }
    case "nouvelle_candidature":
      return { qui, quoi: `a postulé à ton offre${n.detail ? ` « ${n.detail} »` : ""}`, citation: null };
    case "nouveau_post":
      return { qui, quoi: "a publié un nouveau post", citation: n.detail };
    case "eleve_verifie":
      return { qui: null, quoi: `${n.detail ?? "Ton école"} a certifié ton inscription : tu es Élève vérifié`, citation: null };
    case "alternance_validee":
      return { qui: null, quoi: `Ton école a validé ton alternance${n.detail ? ` chez ${n.detail}` : ""}`, citation: null };
  }
}

/** Où mène la notification. */
export function lienNotification(n: Notification, monPseudo: string): string {
  switch (n.type) {
    case "jaime":
    case "commentaire":
    case "reponse":
    case "nouveau_post":
      return n.ref_id ? `/regarder/${n.ref_id}` : "/accueil";
    case "recommandation":
      return `/in/${monPseudo}?onglet=recos`;
    case "abonnement":
      return n.acteur ? `/in/${n.acteur.pseudo}` : "/profil";
    case "message":
      return n.ref_id ? `/messages/${n.ref_id}` : "/messages";
    case "candidature":
      return "/opportunites?onglet=candidatures";
    case "nouvelle_candidature":
      return "/entreprise";
    case "eleve_verifie":
    case "alternance_validee":
      return "/profil";
  }
}
