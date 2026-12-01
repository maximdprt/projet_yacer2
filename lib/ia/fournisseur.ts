import { z } from "zod";
import type { ResumeIA } from "@/lib/types";

/**
 * Entrée du résumé : UNIQUEMENT le contenu du dépôt public et la déclaration
 * « Ce que j'ai fait moi-même ». Jamais de nom, d'e-mail ni de profil (règle 10).
 */
export type EntreeResume = {
  depot: {
    nomComplet: string;
    description: string | null;
    langage: string | null;
    sujets: string[];
    readme: string;
    arborescence: string[];
    fichiers: { chemin: string; contenu: string }[];
  };
  declaration: string | null;
};

export type SortieResume = {
  resume: ResumeIA;
  tokensEntree?: number;
  tokensSortie?: number;
  modele: string;
};

/** Interface commune : permet de changer de modèle ou de fournisseur plus tard. */
export interface FournisseurIA {
  resumer(entree: EntreeResume): Promise<SortieResume>;
}

/**
 * Schéma STRICT de la réponse : exactement les 4 clés attendues, exactement
 * 2 questions. Toute clé en plus (ex. « note », « niveau ») fait échouer la
 * validation : la réponse est rejetée et la tâche retentée.
 */
export const schemaResumeIA = z
  .object({
    quoi: z.string().min(1).max(400),
    stack: z.array(z.string().min(1).max(60)).max(20),
    fait_par_l_etudiant: z.string().min(1).max(600),
    questions: z.array(z.string().min(5).max(400)).length(2),
  })
  .strict();

/** Mots qui trahiraient une note ou un jugement : on rejette par prudence (L2). */
const MOTS_INTERDITS = /\b(\d+\s*\/\s*(10|20|100)|note\s*:|score|classement|employabilit|niveau\s+(junior|senior|débutant|excellent|faible))/i;

export function validerResume(brut: unknown): ResumeIA {
  const resume = schemaResumeIA.parse(brut);
  const texte = [resume.quoi, resume.fait_par_l_etudiant, ...resume.questions].join(" ");
  if (MOTS_INTERDITS.test(texte)) {
    throw new Error("Réponse IA rejetée : elle contient une note ou un jugement.");
  }
  return resume;
}
