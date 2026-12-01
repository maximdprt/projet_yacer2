import type { Metadata } from "next";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getMoi } from "@/lib/auth";
import { FormulaireInscription } from "@/components/auth/formulaire-inscription";
import { BoutonRejoindre } from "@/components/auth/bouton-rejoindre";

export const metadata: Metadata = { title: "Rejoindre mon école" };

/** Lien d'invitation d'une école : inscription rattachée et certifiée automatiquement. */
export default async function PageRejoindre({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await creerClientServeur();
  const [{ data: ecoles }, { data: secteurs }, moi] = await Promise.all([
    supabase.rpc("ecole_par_code", { p_code: code }),
    supabase.from("secteurs").select("code, nom").order("ordre"),
    getMoi(),
  ]);
  const ecole = (ecoles as { id: string; nom: string; ville: string | null }[] | null)?.[0];

  if (!ecole) {
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <h1 className="text-[22px] font-semibold">Lien d&apos;invitation inconnu</h1>
        <p className="mt-2 text-gris-600">Demande un nouveau lien à ton école.</p>
      </div>
    );
  }
  if (moi) {
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <h1 className="text-[22px] font-semibold">Rejoindre {ecole.nom}</h1>
        <p className="mt-2 text-gris-600">Ton profil sera rattaché à l&apos;école et affichera le badge « Élève vérifié ».</p>
        <BoutonRejoindre code={code} />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md px-5 pb-12 pt-4">
      <FormulaireInscription ecoles={[]} secteurs={secteurs ?? []} codeEcole={code} nomEcole={ecole.nom} />
    </div>
  );
}
