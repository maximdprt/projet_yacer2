import { z } from "zod";
import { caseCochee, texteFacultatif, urlHttps } from "./commun";

// Validation des « portes » ouvertes par un pro vérifié.

/** Recommandation : texte obligatoire (300 caractères max), poste visé facultatif, case de transmission. */
export const schemaRecommandation = z.object({
  projet_id: z.string().uuid("Projet invalide."),
  message: z.string().trim().min(1, "Écris ta recommandation.").max(300, "300 caractères maximum."),
  poste_vise: texteFacultatif(120),
  transmission_demandee: caseCochee,
});

/** Échange : message (1 000 caractères max) et lien de prise de rendez-vous (https obligatoire). */
export const schemaEchange = z.object({
  projet_id: z.string().uuid("Projet invalide."),
  message: z.string().trim().min(1, "Écris un message.").max(1000, "1 000 caractères maximum."),
  lien_rdv: urlHttps,
});

export const schemaReponsePorte = z.object({
  porte_id: z.string().uuid("Demande invalide."),
});
