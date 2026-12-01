import type { Metadata } from "next";
import { getSecteurs } from "@/lib/donnees";
import { FormulaireOffre } from "@/components/entreprise/formulaire-offre";
import { TitreEspace } from "@/components/entreprise/pastilles-entreprise";

export const metadata: Metadata = { title: "Publier une offre" };

/** Publier une offre (alternance, stage ou CDI). */
export default async function PageNouvelleOffre() {
  const secteurs = await getSecteurs();
  return (
    <>
      <TitreEspace titre="Publier une offre" description="Elle apparaîtra dans « Opportunités », classée pour chaque étudiant selon des règles publiques." />
      <FormulaireOffre secteurs={secteurs} />
    </>
  );
}
