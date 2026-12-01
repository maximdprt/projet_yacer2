// Outils des tests Playwright : création de comptes de test et connexion SANS mot de passe.
// Les comptes sont créés avec la clé service_role (variable d'environnement de la CI,
// jamais dans le dépôt), marqués demo = true (aucun e-mail envoyé), puis supprimés.
// Connexion : lien magique généré côté serveur (generateLink) → /auth/confirm.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";

export type CompteTest = {
  id: string;
  email: string;
  pseudo: string;
  prenom: string;
  nom: string;
};

let client: SupabaseClient | null = null;

/** Client service_role (côté test uniquement). */
export function admin(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cle) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont nécessaires aux tests de bout en bout.");
  }
  client = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** Suffixe unique par exécution, pour ne jamais entrer en collision avec de vraies données. */
export const SUFFIXE = Date.now().toString(36);

/**
 * Crée un compte de test complet (auth + profil), marqué démo.
 * `options` complète le profil (statut, pro_verifie, visible_recruteurs…).
 */
export async function creerCompte(
  nomCourt: string,
  options: Record<string, unknown> = {},
): Promise<CompteTest> {
  const pseudo = `e2e-${nomCourt}-${SUFFIXE}`.toLowerCase().slice(0, 30);
  const email = `${pseudo}@demo.example.com`;
  const { data, error } = await admin().auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw new Error(`Création du compte ${email} impossible : ${error?.message}`);
  const prenom = nomCourt.charAt(0).toUpperCase() + nomCourt.slice(1);
  const profil = {
    id: data.user.id,
    pseudo,
    prenom,
    nom: "Test",
    statut: "en_recherche",
    github_pseudo: "octocat",
    regles_acceptees_at: new Date().toISOString(),
    demo: true,
    ...options,
  };
  const { error: errProfil } = await admin().from("profils").insert(profil);
  if (errProfil) throw new Error(`Profil ${pseudo} impossible : ${errProfil.message}`);
  return { id: data.user.id, email, pseudo, prenom, nom: "Test" };
}

/** Supprime les comptes de test (cascade sur toutes leurs données). */
export async function supprimerComptes(comptes: (CompteTest | undefined)[]) {
  for (const c of comptes) {
    if (c) await admin().auth.admin.deleteUser(c.id);
  }
}

/** Connecte la page avec un lien magique généré côté serveur (aucun e-mail, aucun mot de passe). */
export async function connecter(page: Page, compte: CompteTest, suite = "/fil") {
  const { data, error } = await admin().auth.admin.generateLink({ type: "magiclink", email: compte.email });
  const jeton = data?.properties?.hashed_token;
  if (error || !jeton) throw new Error(`Lien de connexion impossible : ${error?.message}`);
  await page.goto(`/auth/confirm?token_hash=${jeton}&type=magiclink&suite=${encodeURIComponent(suite)}`);
  await page.waitForURL((url) => !url.pathname.startsWith("/auth/"));
}

/** Crée un projet directement en base (préparation d'un scénario). */
export async function creerProjet(auteurId: string, titre: string): Promise<string> {
  const { data, error } = await admin()
    .from("projets")
    .insert({
      auteur_id: auteurId,
      titre,
      texte: "Projet de test de bout en bout.",
      github_url: "https://github.com/octocat/Hello-World",
      demo: true,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(`Projet impossible : ${error?.message}`);
  return data.id as string;
}
