"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { echapperIlike } from "@/lib/utils";
import {
  COOKIE_CODE_ECOLE,
  coche,
  premiereErreur,
  schemaInscription,
  texte,
  valeurs,
} from "@/lib/validation/profil";
import type { ResultatAction } from "@/lib/types";

/** Trouve une entreprise par son nom (insensible à la casse) ou la crée. Client admin. */
async function idEntreprise(admin: ReturnType<typeof creerClientAdmin>, nom: string | null) {
  if (!nom) return null;
  const { data: existante } = await admin
    .from("entreprises")
    .select("id")
    .ilike("nom", echapperIlike(nom))
    .limit(1)
    .maybeSingle();
  if (existante) return existante.id as string;
  const { data: creee, error } = await admin.from("entreprises").insert({ nom }).select("id").single();
  if (error) {
    // Création concurrente du même nom : on relit.
    const { data } = await admin.from("entreprises").select("id").ilike("nom", echapperIlike(nom)).limit(1).maybeSingle();
    return (data?.id as string | undefined) ?? null;
  }
  return creee.id as string;
}

/**
 * Termine l'inscription (écrans 2 et 3) : crée le profil, rattache l'école
 * (code d'invitation), l'entreprise, et applique l'invitation d'un pro
 * (badge « Pro vérifié » posé automatiquement).
 * Le client ADMIN est utilisé ici car pro_verifie, ecole_id et
 * regles_acceptees_at ne sont jamais écrits directement par le membre.
 */
export async function terminerInscription(
  _etat: ResultatAction | null,
  formData: FormData,
): Promise<ResultatAction> {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user?.email) return { ok: false, erreur: "Ta session a expiré. Reconnecte-toi." };
  const utilisateur = auth.user;

  const resultat = schemaInscription.safeParse({
    statut: texte(formData, "statut"),
    prenom: texte(formData, "prenom"),
    nom: texte(formData, "nom"),
    pseudo: texte(formData, "pseudo"),
    ville: texte(formData, "ville"),
    github_pseudo: texte(formData, "github_pseudo"),
    code_ecole: texte(formData, "code_ecole"),
    recherche_contrats: valeurs(formData, "recherche_contrats"),
    domaines: valeurs(formData, "domaines"),
    disponibilite: texte(formData, "disponibilite"),
    visible_recruteurs: coche(formData, "visible_recruteurs"),
    poste: texte(formData, "poste"),
    entreprise: texte(formData, "entreprise"),
    recrute: coche(formData, "recrute"),
    digest_quotidien: coche(formData, "digest_quotidien"),
    accepte_regles: coche(formData, "accepte_regles"),
    accepte_confidentialite: coche(formData, "accepte_confidentialite"),
  });
  if (!resultat.success) return { ok: false, erreur: premiereErreur(resultat.error) };
  const d = resultat.data;
  const estPro = d.statut === "en_poste";

  const admin = creerClientAdmin();

  // Profil déjà créé (double clic) : on passe directement au fil.
  const { data: dejaLa } = await admin.from("profils").select("id").eq("id", utilisateur.id).maybeSingle();
  if (dejaLa) redirect("/fil");

  // Pseudo libre ?
  const { data: pris } = await admin.from("profils").select("id").eq("pseudo", d.pseudo).maybeSingle();
  if (pris) return { ok: false, erreur: "Ce pseudo est déjà pris." };

  // École : uniquement par le code d'invitation de la promo.
  let ecoleId: string | null = null;
  if (d.code_ecole) {
    const { data: ecole } = await admin
      .from("ecoles")
      .select("id")
      .eq("code_invitation", d.code_ecole.toUpperCase())
      .maybeSingle();
    if (!ecole) return { ok: false, erreur: "Code d'école inconnu. Vérifie le lien reçu de ton école." };
    ecoleId = ecole.id as string;
  }

  // Invitation d'un pro par l'équipe (accord obtenu avant) → badge « Pro vérifié ».
  const { data: invitation } = await admin
    .from("invitations")
    .select("id")
    .ilike("email", echapperIlike(utilisateur.email ?? ""))
    .eq("statut", "envoyee")
    .limit(1)
    .maybeSingle();

  const entrepriseId = estPro ? await idEntreprise(admin, d.entreprise) : null;
  const maintenant = new Date().toISOString();

  const { error } = await admin.from("profils").insert({
    id: utilisateur.id,
    pseudo: d.pseudo,
    prenom: d.prenom,
    nom: d.nom,
    ville: d.ville,
    statut: d.statut,
    github_pseudo: d.github_pseudo,
    ecole_id: ecoleId,
    titre: estPro && d.poste ? d.poste : null,
    // Junior
    recherche_contrats: estPro ? [] : d.recherche_contrats,
    domaines: d.domaines,
    disponibilite: estPro ? null : d.disponibilite,
    visible_recruteurs: estPro ? false : d.visible_recruteurs,
    // Pro
    poste: estPro ? d.poste : null,
    entreprise_id: entrepriseId,
    recrute: estPro ? d.recrute : false,
    digest_quotidien: estPro ? d.digest_quotidien : false,
    pro_verifie: estPro && Boolean(invitation),
    regles_acceptees_at: maintenant,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, erreur: "Ce pseudo est déjà pris." };
    return { ok: false, erreur: "Impossible de créer ton profil. Vérifie les champs et réessaie." };
  }

  // Acceptations horodatées, conservées dans le registre des consentements.
  await admin.from("consentements").insert([
    {
      profil_id: utilisateur.id,
      type: "regles",
      contenu: "J'accepte les règles de la plateforme (page /regles).",
      finalite: "Utilisation du service",
      accorde: true,
    },
    {
      profil_id: utilisateur.id,
      type: "confidentialite",
      contenu: "J'ai lu la politique de confidentialité (page /confidentialite).",
      finalite: "Information sur le traitement des données",
      accorde: true,
    },
  ]);

  if (invitation && estPro) {
    await admin.from("invitations").update({ statut: "acceptee", acceptee_at: maintenant }).eq("id", invitation.id);
  }

  (await cookies()).delete(COOKIE_CODE_ECOLE);
  redirect(`/in/${d.pseudo}?bienvenue=1`);
}
