import type { Metadata } from "next";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { FormulaireInscription } from "@/components/auth/formulaire-inscription";

export const metadata: Metadata = { title: "Créer un compte" };

export default async function PageInscription() {
  const supabase = await creerClientServeur();
  const [ecoles, secteurs] = await Promise.all([
    supabase.from("ecoles").select("id, nom, ville").order("nom"),
    supabase.from("secteurs").select("code, nom").order("ordre"),
  ]);
  return (
    <div className="mx-auto max-w-md px-5 pb-12 pt-4">
      <FormulaireInscription ecoles={ecoles.data ?? []} secteurs={secteurs.data ?? []} />
    </div>
  );
}
