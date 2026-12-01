import "server-only";
import { construireEmailEquipe } from "@/lib/emails/contenus";
import { envoyerEmail } from "@/lib/emails/envoi";

/**
 * Alerte de l'équipe par e-mail à CONTACT_EMAIL (il n'y a ni Discord ni n8n).
 * Appelée uniquement par les gestionnaires de la file de tâches : l'envoi est
 * compté dans EMAIL_DAILY_LIMIT, car la tâche qui l'envoie est comptée
 * (voir verifierQuotaEmails dans lib/taches/email.ts).
 */
export async function alerterEquipe(
  sujet: string,
  texte: string,
  bouton?: { texte: string; url: string },
): Promise<void> {
  const destinataire = process.env.CONTACT_EMAIL;
  if (!destinataire) throw new Error("CONTACT_EMAIL non configurée : impossible d'alerter l'équipe.");
  const contenu = await construireEmailEquipe(sujet, texte, bouton);
  await envoyerEmail(destinataire, contenu.sujet, contenu.html, contenu.texte);
}
