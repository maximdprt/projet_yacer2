import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getEspaceEntreprise } from "@/lib/entreprise";
import { getSecteurs } from "@/lib/donnees";
import { FormulairePageEntreprise } from "@/components/entreprise/formulaire-page-entreprise";
import { TitreEspace } from "@/components/entreprise/pastilles-entreprise";

export const metadata: Metadata = { title: "Page entreprise" };

/** Page entreprise : ce que tout le monde voit sur /e/[slug] (avec les offres et les posts). */
export default async function PagePageEntreprise() {
  const [espace, secteurs] = await Promise.all([getEspaceEntreprise(), getSecteurs()]);
  if (!espace) return null;
  return (
    <>
      <TitreEspace
        titre="Page entreprise"
        description="Visible par tous les membres, avec vos offres ouvertes."
        actions={
          <Link
            href={`/e/${espace.entreprise.slug}`}
            className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-white px-4 text-[14px] font-medium hover:border-noir"
          >
            <ExternalLink className="size-4" aria-hidden /> Voir la page publique
          </Link>
        }
      />
      {espace.entreprise.demo && (
        <p className="mb-4 max-w-2xl rounded-xl border border-border bg-gris-50 px-4 py-3 text-[13.5px] text-gris-600">
          Page de démonstration : vous pouvez parcourir le formulaire, mais les modifications ne sont pas enregistrées.
        </p>
      )}
      <FormulairePageEntreprise entreprise={espace.entreprise} secteurs={secteurs} />
    </>
  );
}
