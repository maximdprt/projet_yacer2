"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckSquare, LayoutDashboard, Link2, School, Users } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Menu de l'espace école : colonne de 220 px sur ordinateur, rangée qui défile sous la
 * barre du haut sur téléphone. « À valider » porte une pastille orange (éléments à traiter).
 */
export function MenuEcole({ aValider }: { aValider: number }) {
  const chemin = usePathname();
  const liens = [
    { href: "/ecole", libelle: "Tableau de bord", icone: LayoutDashboard, actif: chemin === "/ecole" },
    { href: "/ecole/eleves", libelle: "Élèves", icone: Users, actif: chemin.startsWith("/ecole/eleves") },
    { href: "/ecole/a-valider", libelle: "À valider", icone: CheckSquare, actif: chemin.startsWith("/ecole/a-valider"), pastille: aValider },
    { href: "/ecole/inviter", libelle: "Inviter des élèves", icone: Link2, actif: chemin.startsWith("/ecole/inviter") },
    { href: "/ecole/page", libelle: "Page de l'école", icone: School, actif: chemin.startsWith("/ecole/page") },
  ];
  return (
    <nav aria-label="Menu de l'espace école" className="sans-barre overflow-x-auto lg:overflow-visible">
      <ul className="flex gap-1 px-3 py-2 lg:flex-col lg:px-0 lg:py-0">
        {liens.map(({ href, libelle, icone: Icone, actif, pastille }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={actif ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 whitespace-nowrap rounded-full px-3.5 text-[14px] transition-colors",
                actif ? "bg-noir font-semibold text-white" : "text-gris-600 hover:bg-gris-100 hover:text-noir",
              )}
            >
              <Icone className="size-[18px] shrink-0" aria-hidden />
              <span className="flex-1">{libelle}</span>
              {pastille ? (
                <span className="min-w-[20px] rounded-full bg-accent px-1.5 text-center text-[11.5px] font-semibold leading-5 text-accent-foreground">
                  {pastille}
                  <span className="sr-only"> à valider</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
