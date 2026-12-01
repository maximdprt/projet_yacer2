import type { Metadata } from "next";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getSecteurs } from "@/lib/donnees";
import { EntetePage } from "@/components/layout/entete-page";
import { FormulaireProfil } from "@/components/profil/formulaire-profil";

export const metadata: Metadata = { title: "Modifier le profil" };

export default async function PageModifierProfil() {
  const moi = await exigerMoi();
  const supabase = await creerClientServeur();
  const [ecoles, experiences, secteurs, cv] = await Promise.all([
    supabase.from("ecoles").select("id, nom, ville").order("nom"),
    supabase.from("experiences").select("id, poste, entreprise, ville, debut, fin").eq("profil_id", moi.id).order("debut", { ascending: false }),
    getSecteurs(),
    // cv_chemin n'est lisible que par son propriétaire (colonne privée) : on passe par le Storage.
    supabase.storage.from("cv").list(moi.id, { limit: 1, search: "cv.pdf" }),
  ]);
  return (
    <>
      <EntetePage titre="Modifier le profil" retour={`/in/${moi.pseudo}`} />
      {moi.demo && (
        <p className="mx-4 mt-3 rounded-xl border border-border bg-white px-3 py-2.5 text-[13px] text-gris-600">
          Profil de démonstration partagé par tous les visiteurs : tu peux parcourir le formulaire, mais les modifications ne sont pas enregistrées.
        </p>
      )}
      <FormulaireProfil
        moi={moi}
        ecoles={ecoles.data ?? []}
        experiences={experiences.data ?? []}
        secteurs={secteurs}
        cvDepose={(cv.data ?? []).length > 0}
      />
    </>
  );
}
