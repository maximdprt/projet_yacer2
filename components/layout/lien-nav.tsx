"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Lien de la barre du haut : icône, libellé dessous, trait noir sous l'onglet actif,
 * pastille rouge de non-lus (comme LinkedIn).
 */
export function LienNav({
  href,
  libelle,
  icone,
  pastille = 0,
}: {
  href: string;
  libelle: string;
  icone: React.ReactNode;
  pastille?: number;
}) {
  const chemin = usePathname();
  const actif = chemin === href || chemin.startsWith(href + "/");
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      aria-label={pastille > 0 ? `${libelle}, ${pastille} non lu${pastille > 1 ? "s" : ""}` : libelle}
      className={cn(
        "relative flex min-w-[72px] flex-col items-center justify-center border-b-2 px-1 text-xs",
        actif ? "border-texte text-texte" : "border-transparent text-texte-doux hover:text-texte",
      )}
    >
      <span className="relative">
        {icone}
        {pastille > 0 && (
          <span
            aria-hidden
            className="absolute -right-2 -top-1 min-w-[18px] rounded-full bg-alerte px-1 text-center text-[11px] font-medium leading-[18px] text-white"
          >
            {pastille > 99 ? "99+" : pastille}
          </span>
        )}
      </span>
      <span className="mt-0.5" aria-hidden>{libelle}</span>
    </Link>
  );
}
