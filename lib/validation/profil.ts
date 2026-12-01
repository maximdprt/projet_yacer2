import { z } from "zod";
import { COULEURS_BANNIERE, CONTRATS, DOMAINES, TYPES_EXPERIENCE } from "@/lib/constantes";
import { versListe } from "@/lib/utils";

// -----------------------------------------------------------------------------
// Briques réutilisables
// -----------------------------------------------------------------------------

/** Texte facultatif : espaces retirés, chaîne vide → null. */
export const texteOptionnel = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .transform((v) => (v === "" ? null : v));

/** URL https facultative (chaîne vide → null). */
export const urlHttpsOptionnelle = z
  .string()
  .trim()
  .max(500, "Lien trop long.")
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Le lien doit commencer par https://")
  .transform((v) => (v === "" ? null : v));

/** Date facultative au format AAAA-MM-JJ (chaîne vide → null). */
export const dateOptionnelle = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide.")
  .transform((v) => (v === "" ? null : v));

export const schemaPseudo = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{2,29}$/, "Pseudo : 3 à 30 caractères, minuscules, chiffres et tirets.");

export const schemaGithub = z
  .string()
  .trim()
  // Accepte aussi un lien complet https://github.com/<pseudo>
  .transform((v) => v.replace(/^https:\/\/github\.com\//, "").replace(/\/$/, ""))
  .refine((v) => v === "" || /^[A-Za-z0-9-]{1,39}$/.test(v), "Pseudo GitHub invalide.")
  .transform((v) => (v === "" ? null : v));

const valeursDomaines = DOMAINES.map((d) => d.valeur) as [string, ...string[]];
const valeursContrats = CONTRATS.map((c) => c.valeur) as [string, ...string[]];

export const schemaDomaines = z.array(z.enum(valeursDomaines)).max(5, "5 domaines maximum.");
export const schemaContrats = z.array(z.enum(valeursContrats)).max(4);

/** Liste saisie « a, b, c » → tableau propre. */
export const listeSaisie = (max: number) => z.string().transform((v) => versListe(v, max));

// -----------------------------------------------------------------------------
// Connexion
// -----------------------------------------------------------------------------
export const schemaConnexion = z.object({
  email: z.email("Adresse e-mail invalide."),
  suite: z.string().optional(),
});

/** Nom du cookie posé par /rejoindre/[code] (lien d'invitation de la promo). */
export const COOKIE_CODE_ECOLE = "porte_code_ecole";

/** N'accepte qu'un chemin interne (« /fil », « /p/123 ») : jamais une URL externe. */
export function suiteSure(suite: string | null | undefined, defaut = "/fil") {
  if (!suite || !suite.startsWith("/") || suite.startsWith("//") || suite.includes("\\")) return defaut;
  return suite;
}

// -----------------------------------------------------------------------------
// Inscription (écrans 2 et 3)
// -----------------------------------------------------------------------------
export const schemaInscription = z
  .object({
    statut: z.enum(["en_recherche", "en_poste"], "Choisis ton statut."),
    prenom: z.string().trim().min(1, "Prénom obligatoire.").max(60),
    nom: z.string().trim().min(1, "Nom obligatoire.").max(60),
    pseudo: schemaPseudo,
    ville: texteOptionnel(80),
    github_pseudo: schemaGithub,
    code_ecole: texteOptionnel(20),
    // Junior
    recherche_contrats: schemaContrats,
    domaines: schemaDomaines,
    disponibilite: dateOptionnelle,
    visible_recruteurs: z.boolean(),
    // Pro
    poste: texteOptionnel(120),
    entreprise: texteOptionnel(120),
    recrute: z.boolean(),
    digest_quotidien: z.boolean(),
    // Acceptations obligatoires
    accepte_regles: z.literal(true, "Tu dois accepter les règles."),
    accepte_confidentialite: z.literal(true, "Tu dois accepter la politique de confidentialité."),
  })
  .refine((d) => d.statut === "en_poste" || d.github_pseudo !== null, {
    message: "Le pseudo GitHub est obligatoire pour un junior.",
    path: ["github_pseudo"],
  })
  .refine((d) => d.statut === "en_recherche" || d.poste !== null, {
    message: "Indique ton poste.",
    path: ["poste"],
  });

// -----------------------------------------------------------------------------
// Édition du profil
// -----------------------------------------------------------------------------
export const schemaProfil = z
  .object({
    prenom: z.string().trim().min(1, "Prénom obligatoire.").max(60),
    nom: z.string().trim().min(1, "Nom obligatoire.").max(60),
    pseudo: schemaPseudo,
    titre: texteOptionnel(120),
    ville: texteOptionnel(80),
    banniere_couleur: z.enum(COULEURS_BANNIERE),
    statut: z.enum(["en_recherche", "en_alternance", "en_poste"]),
    a_propos: texteOptionnel(2000),
    competences: listeSaisie(30),
    github_pseudo: schemaGithub,
    linkedin_url: urlHttpsOptionnelle,
    portfolio_url: urlHttpsOptionnelle,
    cv_url: urlHttpsOptionnelle,
    recherche_contrats: schemaContrats,
    domaines: schemaDomaines,
    disponibilite: dateOptionnelle,
    poste: texteOptionnel(120),
    entreprise: texteOptionnel(120),
    recrute: z.boolean(),
  })
  .refine((d) => d.statut === "en_poste" || d.github_pseudo !== null, {
    message: "Le pseudo GitHub est obligatoire pour un junior.",
    path: ["github_pseudo"],
  });

// -----------------------------------------------------------------------------
// Onglets et expériences
// -----------------------------------------------------------------------------
export const schemaOnglet = z.object({
  nom: z.string().trim().min(1, "Nom obligatoire.").max(40, "40 caractères maximum."),
});

const valeursTypesExperience = TYPES_EXPERIENCE.map((t) => t.valeur) as [string, ...string[]];

export const schemaExperience = z
  .object({
    titre: z.string().trim().min(2, "Titre obligatoire.").max(120),
    organisation: z.string().trim().min(1, "Organisation obligatoire.").max(120),
    type: z.enum(valeursTypesExperience),
    debut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de début obligatoire."),
    fin: dateOptionnelle,
    stack: listeSaisie(15),
    description: texteOptionnel(1500),
  })
  .refine((d) => d.fin === null || d.fin >= d.debut, {
    message: "La date de fin doit suivre la date de début.",
    path: ["fin"],
  });

export const schemaFormation = z
  .object({
    ecole_nom: z.string().trim().min(1, "Nom de l'école obligatoire.").max(120),
    diplome: texteOptionnel(120),
    debut: dateOptionnelle,
    fin: dateOptionnelle,
  })
  .refine((d) => d.fin === null || d.debut === null || d.fin >= d.debut, {
    message: "La date de fin doit suivre la date de début.",
    path: ["fin"],
  });

// -----------------------------------------------------------------------------
// Réglages
// -----------------------------------------------------------------------------
export const schemaVisibilite = z.object({
  visible_recruteurs: z.boolean(),
  profil_masque: z.boolean(),
  afficher_en_ligne: z.boolean(),
});

export const schemaEmails = z.object({
  conseil: z.boolean(),
  reponse: z.boolean(),
  porte: z.boolean(),
  message: z.boolean(),
  preuve: z.boolean(),
  digest_quotidien: z.boolean(),
});

/** Première erreur lisible d'un résultat Zod. */
export function premiereErreur(erreur: z.ZodError) {
  return erreur.issues[0]?.message ?? "Formulaire invalide.";
}

/** Case cochée dans un FormData. */
export function coche(formData: FormData, nom: string) {
  return formData.get(nom) === "on" || formData.get(nom) === "true";
}

/** Valeur texte d'un FormData (chaîne vide si absente). */
export function texte(formData: FormData, nom: string) {
  const v = formData.get(nom);
  return typeof v === "string" ? v : "";
}

/** Toutes les valeurs d'un champ multiple (cases à cocher de même nom). */
export function valeurs(formData: FormData, nom: string) {
  return formData.getAll(nom).filter((v): v is string => typeof v === "string");
}
