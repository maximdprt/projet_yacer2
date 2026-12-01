import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/config";
import { construireEmail, type ContexteEmail } from "@/lib/emails/contenus";
import { envoyerEmail } from "@/lib/emails/envoi";
import { debutJourUtc, demainUtc, lireLimite, quotaAtteint } from "@/lib/regles/limites";
import { ReporterTache, type Gestionnaire } from "@/lib/taches/types";

/** Types de tâches qui envoient un e-mail : tous comptent dans EMAIL_DAILY_LIMIT. */
export const TYPES_ENVOYANT_UN_EMAIL = [
  "email",
  "digest_pros",
  "alerte_equipe",
  "stats_quotidiennes",
  "relance_sans_conseil",
] as const;

/**
 * Vérifie le quota quotidien d'e-mails (EMAIL_DAILY_LIMIT, sous la limite Gmail
 * d'environ 500 destinataires par jour). Au-delà : report à demain, jamais perdu.
 * Les e-mails internes à l'équipe sont comptés mais jamais bloqués (marge d'environ
 * 100 sous la limite Gmail), pour qu'une alerte n'attende pas le lendemain.
 */
export async function verifierQuotaEmails(admin: SupabaseClient, maintenant: Date) {
  const { count, error } = await admin
    .from("taches")
    .select("id", { count: "exact", head: true })
    .in("type", [...TYPES_ENVOYANT_UN_EMAIL])
    .eq("statut", "faite")
    .gte("termine_at", debutJourUtc(maintenant).toISOString());
  if (error) throw new Error(`Comptage des e-mails impossible : ${error.message}`);
  if (quotaAtteint(count ?? 0, lireLimite("EMAIL_DAILY_LIMIT", 400))) {
    throw new ReporterTache(demainUtc(maintenant), "Quota d'e-mails du jour atteint.");
  }
}

/**
 * Envoie un e-mail à un membre. Ne JAMAIS écrire à un profil de démo.
 * Renvoie false si l'envoi a été volontairement ignoré.
 */
export async function envoyerAuProfil(
  admin: SupabaseClient,
  profilId: string,
  modele: string,
  donnees: Record<string, unknown>,
  contexte: ContexteEmail = {},
): Promise<boolean> {
  const { data: profil } = await admin.from("profils").select("id, demo").eq("id", profilId).maybeSingle();
  if (!profil || profil.demo) return false; // compte supprimé ou donnée de démo

  const { data, error } = await admin.auth.admin.getUserById(profilId);
  const email = data?.user?.email;
  if (error || !email) return false;

  const contenu = await construireEmail(modele, donnees, contexte);
  await envoyerEmail(email, contenu.sujet, contenu.html, contenu.texte);
  return true;
}

/** Fiche récapitulative pour le pro : uniquement si l'accord du junior est EN COURS. */
async function preparerFiche(admin: SupabaseClient, porteId: string): Promise<ContexteEmail | null> {
  const { data: accorde } = await admin.rpc("transmission_accordee", { p_porte: porteId });
  if (accorde !== true) return null;

  const { data: porte } = await admin
    .from("portes")
    .select("projet_id, junior_id, poste_vise, message")
    .eq("id", porteId)
    .maybeSingle();
  if (!porte) return null;

  const [{ data: junior }, { data: projet }] = await Promise.all([
    admin
      .from("profils")
      .select("pseudo, prenom, nom, titre, ville, github_pseudo, cv_url, linkedin_url, portfolio_url")
      .eq("id", porte.junior_id)
      .maybeSingle(),
    admin.from("projets").select("id, titre, github_url").eq("id", porte.projet_id).maybeSingle(),
  ]);
  if (!junior || !projet) return null;

  const fiche: NonNullable<ContexteEmail["fiche"]> = [
    { libelle: "Junior", valeur: `${junior.prenom} ${junior.nom}` },
    { libelle: "Profil public", valeur: `${SITE_URL}/in/${junior.pseudo}`, lien: `${SITE_URL}/in/${junior.pseudo}` },
  ];
  if (junior.titre) fiche.push({ libelle: "Titre", valeur: junior.titre });
  if (junior.ville) fiche.push({ libelle: "Ville", valeur: junior.ville });
  if (junior.cv_url) fiche.push({ libelle: "CV", valeur: "Lien vers le CV", lien: junior.cv_url });
  if (junior.github_pseudo)
    fiche.push({ libelle: "GitHub", valeur: junior.github_pseudo, lien: `https://github.com/${junior.github_pseudo}` });
  if (junior.linkedin_url) fiche.push({ libelle: "LinkedIn", valeur: "Profil LinkedIn", lien: junior.linkedin_url });
  if (junior.portfolio_url) fiche.push({ libelle: "Portfolio", valeur: junior.portfolio_url, lien: junior.portfolio_url });
  fiche.push({ libelle: "Projet relu", valeur: projet.titre, lien: `${SITE_URL}/projet/${projet.id}` });
  fiche.push({ libelle: "Dépôt", valeur: projet.github_url, lien: projet.github_url });
  if (porte.poste_vise) fiche.push({ libelle: "Poste visé", valeur: porte.poste_vise });
  fiche.push({ libelle: "Ta recommandation", valeur: porte.message });
  return { fiche };
}

/** Lien d'invitation Supabase (token_hash vérifié par /auth/confirm). */
async function preparerInvitation(
  admin: SupabaseClient,
  donnees: Record<string, unknown>,
): Promise<ContexteEmail | null> {
  const invitationId = String(donnees.invitation_id ?? "");
  const email = String(donnees.email ?? "");
  const { data: invitation } = await admin
    .from("invitations")
    .select("id, statut")
    .eq("id", invitationId)
    .maybeSingle();
  if (!invitation || invitation.statut !== "envoyee") return null;

  const options = { redirectTo: `${SITE_URL}/inscription`, data: { invitation_id: invitationId } };
  let type: "invite" | "magiclink" = "invite";
  let resultat = await admin.auth.admin.generateLink({ type: "invite", email, options });

  if (resultat.error) {
    // L'adresse a déjà un compte : on envoie un lien magique classique.
    type = "magiclink";
    resultat = await admin.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo: options.redirectTo } });
    if (resultat.error) throw new Error(`Lien d'invitation impossible : ${resultat.error.message}`);
    // Compte existant : le badge Pro vérifié est posé tout de suite (accord obtenu par l'équipe).
    const userId = resultat.data.user?.id;
    if (userId) {
      await admin.from("profils").update({ pro_verifie: true }).eq("id", userId);
    }
  }

  const hash = resultat.data.properties?.hashed_token;
  if (!hash) throw new Error("Jeton d'invitation absent.");
  const lien = `${SITE_URL}/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=${type}&suite=/inscription`;
  return { lienInvitation: lien };
}

/** Gestionnaire de la tâche `email`. */
export const gestionnaireEmail: Gestionnaire = {
  async executer(tache, { admin, maintenant }) {
    const donnees = tache.donnees;
    const modele = String(donnees.modele ?? "");

    await verifierQuotaEmails(admin, maintenant);

    // Invitation d'un pro : pas encore membre, adresse fournie par l'équipe.
    if (modele === "invitation") {
      const contexte = await preparerInvitation(admin, donnees);
      if (!contexte) return "invitation ignorée (déjà traitée)";
      const contenu = await construireEmail(modele, donnees, contexte);
      await envoyerEmail(String(donnees.email), contenu.sujet, contenu.html, contenu.texte);
      return "invitation envoyée";
    }

    const profilId = String(donnees.profil_id ?? "");
    if (!profilId) throw new Error("Tâche email sans destinataire.");

    let contexte: ContexteEmail = {};
    if (modele === "fiche_recap") {
      const fiche = await preparerFiche(admin, String(donnees.porte_id ?? ""));
      // Accord retiré avant l'envoi : on n'envoie rien (règle L1).
      if (!fiche) return "fiche non envoyée : accord absent ou retiré";
      contexte = fiche;
    }

    const envoye = await envoyerAuProfil(admin, profilId, modele, donnees, contexte);
    return envoye ? `e-mail ${modele} envoyé` : `e-mail ${modele} ignoré (démo ou compte supprimé)`;
  },
};
