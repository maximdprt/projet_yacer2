import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { COLONNES_OFFRE, getEspaceEntreprise } from "@/lib/entreprise";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getSecteurs } from "@/lib/donnees";
import { FormulaireOffre } from "@/components/entreprise/formulaire-offre";
import { TitreEspace } from "@/components/entreprise/pastilles-entreprise";
import type { Offre } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier l'offre" };

/** Modifier une offre de mon entreprise. */
export default async function PageModifierOffre({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const espace = await getEspaceEntreprise();
  if (!espace || !z.uuid().safeParse(id).success) notFound();
  const supabase = await creerClientServeur();
  const [{ data }, secteurs] = await Promise.all([
    supabase.from("offres").select(COLONNES_OFFRE).eq("id", id).eq("entreprise_id", espace.entreprise.id).maybeSingle(),
    getSecteurs(),
  ]);
  if (!data) notFound();
  const offre = data as unknown as Offre;
  return (
    <>
      <TitreEspace titre="Modifier l'offre" description={offre.titre} />
      <FormulaireOffre offre={offre} secteurs={secteurs} />
    </>
  );
}
