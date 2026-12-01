"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { ResultatAction } from "@/lib/types";
import { CONNEXION_ACTIVE } from "@/lib/demo";

const FERMEE = "La connexion n'est pas encore ouverte : l'app est en démo.";

const schemaConnexion = z.object({
  email: z.email("Adresse e-mail invalide."),
  mot_de_passe: z.string().min(1, "Mot de passe requis."),
  suite: z.string().optional(),
});

/** Connexion par e-mail et mot de passe, puis redirection selon le type de compte. */
export async function seConnecter(_etat: ResultatAction | null, formulaire: FormData): Promise<ResultatAction> {
  if (!CONNEXION_ACTIVE) return { ok: false, erreur: FERMEE };
  const d = schemaConnexion.safeParse(Object.fromEntries(formulaire));
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.auth.signInWithPassword({ email: d.data.email, password: d.data.mot_de_passe });
  if (error || !data.user) return { ok: false, erreur: "E-mail ou mot de passe incorrect." };

  const suite = d.data.suite;
  if (suite && suite.startsWith("/") && !suite.startsWith("//")) redirect(suite);
  const { data: profil } = await supabase.from("profils").select("type").eq("id", data.user.id).maybeSingle();
  redirect(profil?.type === "entreprise_admin" ? "/entreprise" : profil?.type === "ecole_admin" ? "/ecole" : "/accueil");
}

const schemaInscription = z
  .object({
    type: z.enum(["membre", "entreprise_admin", "ecole_admin"]),
    email: z.email("Adresse e-mail invalide."),
    mot_de_passe: z.string().min(8, "Le mot de passe doit faire au moins 8 caractères."),
    prenom: z.string().trim().min(1, "Prénom requis.").max(60),
    nom: z.string().trim().min(1, "Nom requis.").max(60),
    statut: z.enum(["etudiant", "pro"]).default("etudiant"),
    ecole_id: z.string().optional(),
    ecole_code: z.string().optional(),
    organisation: z.string().trim().max(120).optional(),
    secteurs: z.string().optional(),
    contrat: z.string().optional(),
    consentement: z.literal("on", { message: "Tu dois accepter les règles et la politique de confidentialité." }),
  })
  .refine((v) => v.type === "membre" || (v.organisation && v.organisation.length >= 2), {
    message: "Indique le nom de ton entreprise ou de ton école.",
  });

/** Inscription : le profil (et la page entreprise ou école) est créé par un trigger SQL. */
export async function sInscrire(_etat: ResultatAction | null, formulaire: FormData): Promise<ResultatAction> {
  if (!CONNEXION_ACTIVE) return { ok: false, erreur: FERMEE };
  const d = schemaInscription.safeParse(Object.fromEntries(formulaire));
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const v = d.data;
  const secteurs = (v.secteurs ?? "").split(",").filter(Boolean).slice(0, 3);
  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.signUp({
    email: v.email,
    password: v.mot_de_passe,
    options: {
      data: {
        type: v.type,
        statut: v.type === "membre" ? v.statut : "pro",
        prenom: v.prenom,
        nom: v.nom,
        ecole_id: v.ecole_id || null,
        ecole_code: v.ecole_code || null,
        organisation: v.organisation || null,
        secteurs,
        recherche_contrats: v.contrat ? [v.contrat] : [],
        titre:
          v.type === "entreprise_admin" ? `Recruteur · ${v.organisation}` : v.type === "ecole_admin" ? `Admin · ${v.organisation}` : null,
        // Consentement horodaté côté base (profils.consentement_at)
        consentement: true,
      },
    },
  });
  if (error) {
    return { ok: false, erreur: error.message.toLowerCase().includes("registered") ? "Un compte existe déjà avec cet e-mail." : error.message };
  }
  // Confirmation par e-mail désactivée en V1 : la session est ouverte tout de suite.
  redirect(v.type === "entreprise_admin" ? "/entreprise" : v.type === "ecole_admin" ? "/ecole" : "/accueil");
}

export async function seDeconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut({ scope: "local" });
  // En démo, le proxy rouvre aussitôt le compte de démo de Léa.
  redirect(CONNEXION_ACTIVE ? "/connexion" : "/accueil");
}
