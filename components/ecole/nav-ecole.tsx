import Link from "next/link";
import { cn } from "@/lib/utils";

/** Navigation interne de l'espace école. */
export function NavEcole({ actif, nomEcole }: { actif: "tableau" | "preuves"; nomEcole: string }) {
  const lien = (href: string, cle: typeof actif, libelle: string) => (
    <Link
      href={href}
      aria-current={actif === cle ? "page" : undefined}
      className={cn(
        "rounded-full px-4 py-1.5 text-sm font-medium",
        actif === cle ? "bg-violet text-white" : "text-texte-doux hover:bg-white hover:text-texte",
      )}
    >
      {libelle}
    </Link>
  );
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <h1 className="mr-4 text-xl font-medium">Espace école · {nomEcole}</h1>
      <nav aria-label="Espace école" className="flex gap-1">
        {lien("/ecole", "tableau", "Tableau de bord")}
        {lien("/ecole/preuves", "preuves", "Preuves de signature")}
      </nav>
    </div>
  );
}
