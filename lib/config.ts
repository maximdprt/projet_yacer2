// Configuration publique de l'application.
// Le nom de l'app n'est pas encore choisi : une seule constante à changer plus tard.
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "[Nom]";

// URL publique du site (sert aux liens des e-mails et aux redirections d'auth).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

// Promesse affichée sur l'accueil.
export const PROMESSE = "Un projet relu. Une porte qui peut s'ouvrir.";

// Rappel affiché sous chaque champ libre (données minimales, RGPD).
export const RAPPEL_DONNEES_SENSIBLES = "N'indique pas de données sensibles.";

// Mention obligatoire à la fin de chaque page légale.
export const MENTION_JURISTE =
  "Document de travail, à faire valider par un juriste avant un lancement commercial.";

// Mention de transparence accompagnant chaque résumé IA (AI Act, article 50).
export const MENTION_RESUME_IA = "Résumé généré par IA, à vérifier";
