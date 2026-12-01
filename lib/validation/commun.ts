import { z } from "zod";
import { versListe } from "@/lib/utils";

// Briques de validation partagées (Zod 4). Toujours appliquées CÔTÉ SERVEUR.

/** Texte libre facultatif : chaîne vide → null, longueur maximale. */
export const texteFacultatif = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** URL https facultative (vide → null). */
export const urlHttpsFacultative = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .transform((v) => v ?? null)
  .refine((v) => v === null || /^https:\/\/\S+$/.test(v), "L'adresse doit commencer par https://");

/** URL https obligatoire. */
export const urlHttps = z
  .string()
  .trim()
  .min(1, "Lien obligatoire.")
  .regex(/^https:\/\/\S+$/, "L'adresse doit commencer par https://")
  .max(500, "Adresse trop longue.");

/** Lien GitHub d'un dépôt : https://github.com/<owner>/<repo> */
export const REGEX_GITHUB = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/;

export const urlGithub = z
  .string()
  .trim()
  .transform((v) => v.replace(/\.git$/, "").replace(/\/$/, ""))
  .refine((v) => REGEX_GITHUB.test(v), "Le lien doit être de la forme https://github.com/<compte>/<dépôt>");

/** Liste de tags saisie « react, node » → tableau propre. */
export const listeTags = (max = 15) =>
  z
    .string()
    .optional()
    .transform((v) => versListe(v ?? "", max));

/** Identifiant uuid. */
export const uuid = z.string().uuid("Identifiant invalide.");

/** uuid facultatif (vide → null). */
export const uuidFacultatif = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || z.string().uuid().safeParse(v).success, "Identifiant invalide.");

/** Case à cocher HTML : « on » / « true » → true. */
export const caseCochee = z
  .union([z.string(), z.boolean(), z.null(), z.undefined()])
  .transform((v) => v === true || v === "on" || v === "true");

/** Premier message d'erreur Zod, lisible. */
export function premiereErreur(erreur: z.ZodError) {
  return erreur.issues[0]?.message ?? "Données invalides.";
}
