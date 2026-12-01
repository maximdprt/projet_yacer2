import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getEspaceEcole } from "@/lib/ecole";
import { Avatar } from "@/components/avatar";
import { FormulairePageEcole } from "@/components/ecole/formulaire-page-ecole";

export const metadata: Metadata = { title: "Page de l'école" };

/** Page de l'école : ce que tout le monde voit sur la page publique /ecoles/[slug]. */
export default async function PageDeLEcole() {
  const espace = await getEspaceEcole();
  if (!espace) return null;
  const { ecole } = espace;

  return (
    <div className="max-w-[720px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight">Page de l&apos;école</h1>
          <p className="text-[14px] text-gris-500">Visible par tous les membres, avec vos élèves vérifiés.</p>
        </div>
        <Link
          href={`/ecoles/${ecole.slug}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-white px-4 text-[13.5px] font-medium hover:bg-gris-100"
        >
          Voir la page publique <ExternalLink className="size-4" aria-hidden />
        </Link>
      </div>

      <section className="flex items-center gap-4 rounded-2xl border border-border bg-white p-5">
        <Avatar profil={{ id: ecole.id, nom: ecole.nom, logo_url: ecole.logo_url }} taille={64} carre />
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold">{ecole.nom}</p>
          <p className="text-[13.5px] text-gris-500">{ecole.ville ?? "Ville non renseignée"}</p>
          <p className="font-mono text-[12.5px] text-gris-500">/ecoles/{ecole.slug}</p>
        </div>
      </section>

      {ecole.demo && (
        <p className="rounded-xl border border-border bg-gris-50 px-4 py-3 text-[13.5px] text-gris-600">
          Page de démonstration : vous pouvez parcourir le formulaire, mais les modifications ne sont pas enregistrées.
        </p>
      )}

      <section className="rounded-2xl border border-border bg-white p-5">
        <FormulairePageEcole ecole={ecole} />
      </section>
    </div>
  );
}
