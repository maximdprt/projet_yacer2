import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { FormulaireInscription, type PreRemplissage } from "@/components/inscription/formulaire-inscription";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { echapperIlike } from "@/lib/utils";
import { COOKIE_CODE_ECOLE } from "@/lib/validation/profil";

export const metadata: Metadata = { title: "Inscription" };

/**
 * Inscription en 3 écrans :
 *  1. e-mail (déjà validé par le lien magique) ;
 *  2. statut et identité (école par code d'invitation) ;
 *  3. recherche ou poste, visibilité, résumé quotidien, acceptation des règles.
 */
export default async function PageInscription({
  searchParams,
}: {
  searchParams: Promise<{ profil?: string; code?: string }>;
}) {
  const { profil, code } = await searchParams;
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user?.email) redirect("/connexion?suite=/inscription");

  // Profil déjà créé : rien à faire ici.
  const { data: existant } = await supabase.from("profils").select("id").eq("id", auth.user.id).maybeSingle();
  if (existant) redirect("/fil");

  // Code d'école : paramètre ?code= ou cookie posé par le lien d'invitation /rejoindre/[code].
  const codeEcole = (code ?? (await cookies()).get(COOKIE_CODE_ECOLE)?.value ?? "").toUpperCase();
  let nomEcole: string | null = null;
  const admin = creerClientAdmin();
  if (codeEcole) {
    const { data: ecole } = await admin.from("ecoles").select("nom").eq("code_invitation", codeEcole).maybeSingle();
    nomEcole = (ecole?.nom as string | undefined) ?? null;
  }

  // Pro invité par l'équipe : on préremplit prénom, poste, entreprise, domaines.
  const { data: invitation } = await admin
    .from("invitations")
    .select("prenom, entreprise, poste, domaines")
    .ilike("email", echapperIlike(auth.user.email))
    .eq("statut", "envoyee")
    .limit(1)
    .maybeSingle();

  const pre: PreRemplissage = {
    email: auth.user.email,
    statut: invitation || profil === "pro" ? "en_poste" : "en_recherche",
    prenom: (invitation?.prenom as string | null) ?? "",
    poste: (invitation?.poste as string | null) ?? "",
    entreprise: (invitation?.entreprise as string | null) ?? "",
    domaines: (invitation?.domaines as string[] | null) ?? [],
    invite: Boolean(invitation),
    codeEcole: nomEcole ? codeEcole : "",
    nomEcole,
  };

  return (
    <Card className="p-6 sm:p-8">
      <FormulaireInscription pre={pre} />
    </Card>
  );
}
