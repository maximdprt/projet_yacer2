import { z } from "zod";
import { listeTags, texteFacultatif, urlGithub, urlHttpsFacultative, uuidFacultatif } from "./commun";

// Validation d'un projet (= un post). Les longueurs reprennent les contraintes SQL.
export const schemaProjet = z.object({
  titre: z.string().trim().min(3, "Titre : 3 caractères minimum.").max(120, "Titre : 120 caractères maximum."),
  texte: z.string().trim().min(1, "Présente ton projet en quelques lignes.").max(3000, "Texte : 3 000 caractères maximum."),
  github_url: urlGithub,
  demo_url: urlHttpsFacultative,
  stack: listeTags(15),
  fait_moi_meme: texteFacultatif(1500),
  a_relire: texteFacultatif(1500),
  construit_avec: z.enum(["sans_ia", "avec_ia", "les_deux"], { message: "Indique comment tu l'as construit." }),
  onglet_id: uuidFacultatif,
});

export type EntreeProjet = z.infer<typeof schemaProjet>;

/** Lit un FormData de formulaire projet en objet brut pour Zod. */
export function lireFormulaireProjet(fd: FormData) {
  return {
    titre: fd.get("titre") ?? "",
    texte: fd.get("texte") ?? "",
    github_url: fd.get("github_url") ?? "",
    demo_url: fd.get("demo_url") ?? "",
    stack: fd.get("stack") ?? "",
    fait_moi_meme: fd.get("fait_moi_meme") ?? "",
    a_relire: fd.get("a_relire") ?? "",
    construit_avec: fd.get("construit_avec") ?? "sans_ia",
    onglet_id: fd.get("onglet_id") ?? "",
  };
}

export const schemaCommentaire = z.object({
  projet_id: z.string().uuid("Projet invalide."),
  parent_id: uuidFacultatif,
  contenu: z.string().trim().min(1, "Écris ton conseil.").max(1500, "1 500 caractères maximum."),
});

export const schemaSignalement = z.object({
  cible_type: z.enum(["projet", "commentaire", "profil", "message", "conversation"]),
  cible_id: z.string().uuid("Cible invalide."),
  raison: z.string().trim().min(3, "Explique en quelques mots (3 caractères minimum).").max(1000, "1 000 caractères maximum."),
});

/** Republication (commentaire facultatif, 1 000 caractères max). */
export const schemaRepublication = z.object({
  projet_id: z.string().uuid("Projet invalide."),
  commentaire: texteFacultatif(1000),
});
