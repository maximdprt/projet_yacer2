// Entrée directe dans le réseau social, sans écran de connexion.
//
// Tant que NEXT_PUBLIC_CONNEXION_ACTIVE n'est pas « 1 », chaque visiteur est connecté
// automatiquement (par le serveur, dans proxy.ts) à un compte de démo partagé. Le mot de
// passe de ces comptes est un secret serveur (DEMO_MOT_DE_PASSE) : il n'est jamais envoyé
// au navigateur. La base empêche de modifier ou de supprimer un compte de démo (migration 8).
//
// Pour ouvrir la connexion et la création de compte : NEXT_PUBLIC_CONNEXION_ACTIVE=1
// (voir README, section « Activer la connexion »).
// Changer de compte de démo : action changerCompteDemo (lib/actions/demo.ts).

export const CONNEXION_ACTIVE = process.env.NEXT_PUBLIC_CONNEXION_ACTIVE === "1";

export type CompteDemo = "etudiant" | "recruteur" | "ecole";

/** Les 3 comptes de démo proposés dans « Changer de compte ». */
export const COMPTES_DEMO: Record<CompteDemo, { email: string; nom: string; role: string; accueil: string }> = {
  etudiant: { email: "etudiant@demo.fr", nom: "Léa Martin", role: "Étudiante en cybersécurité", accueil: "/accueil" },
  recruteur: { email: "recruteur@demo.fr", nom: "Karim Brahimi", role: "Recruteur chez Ubisoft", accueil: "/entreprise" },
  ecole: { email: "ecole@demo.fr", nom: "Camille Durand", role: "Admin d'Eugenia School", accueil: "/ecole" },
};

export function estCompteDemo(valeur: string | null | undefined): valeur is CompteDemo {
  return valeur === "etudiant" || valeur === "recruteur" || valeur === "ecole";
}
