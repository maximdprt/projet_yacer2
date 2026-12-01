import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { APP_NAME } from "@/lib/config";

/**
 * Envoi SMTP via Gmail (smtp.gmail.com:465, mot de passe d'application).
 * Appelé UNIQUEMENT par le worker (gestionnaire `email`), jamais depuis une page.
 */
let transport: Transporter | null = null;

function obtenirTransport(): Transporter {
  if (transport) return transport;
  const port = Number(process.env.SMTP_PORT || 465);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  return transport;
}

export async function envoyerEmail(destinataire: string, sujet: string, html: string, texte: string): Promise<void> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    throw new Error("SMTP non configuré (SMTP_USER / SMTP_PASSWORD).");
  }
  const expediteur = process.env.EMAIL_FROM || process.env.SMTP_USER;
  await obtenirTransport().sendMail({
    from: `"${APP_NAME}" <${expediteur}>`,
    to: destinataire,
    subject: sujet,
    html,
    text: texte,
  });
}
