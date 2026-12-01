"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Building2, MessageCircle, Plus, UserSearch, Users, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Menu de l'espace entreprise : à gauche (220 px) sur ordinateur, en bandeau qui défile
 * sous la barre du haut sur téléphone. Le bouton noir « Publier une offre » est toujours visible.
 */
export function MenuEntreprise({ nbNouvelles }: { nbNouvelles: number }) {
  const chemin = usePathname();
  const liens = [
    { href: "/entreprise", libelle: "Mes offres", icone: Briefcase, actif: chemin === "/entreprise" || chemin.startsWith("/entreprise/offres") },
    { href: "/entreprise/candidatures", libelle: "Candidatures", icone: Inbox, actif: chemin.startsWith("/entreprise/candidatures"), pastille: nbNouvelles },
    { href: "/entreprise/talents", libelle: "Chercher des talents", icone: UserSearch, actif: chemin.startsWith("/entreprise/talents") },
    { href: "/entreprise/page-publique", libelle: "Page entreprise", icone: Building2, actif: chemin.startsWith("/entreprise/page-publique") },
    { href: "/entreprise/recruteurs", libelle: "Recruteurs", icone: Users, actif: chemin.startsWith("/entreprise/recruteurs") },
    { href: "/messages", libelle: "Messages", icone: MessageCircle, actif: false },
  ];
  return (
    <nav aria-label="Espace entreprise" className="lg:sticky lg:top-14 lg:h-[calc(100dvh-56px)] lg:w-[220px] lg:shrink-0 lg:border-r lg:border-border lg:bg-white lg:px-3 lg:py-5">
      <Link
        href="/entreprise/offres/nouvelle"
        className="mb-4 hidden h-11 items-center justify-center gap-2 rounded-full bg-noir text-[14px] font-semibold text-white hover:bg-noir/85 lg:flex"
      >
        <Plus className="size-4" aria-hidden /> Publier une offre
      </Link>
      <ul className="flex gap-1 overflow-x-auto border-b border-border bg-white px-3 py-2 sans-barre lg:flex-col lg:border-0 lg:bg-transparent lg:p-0">
        {liens.map(({ href, libelle, icone: Icone, actif, pastille }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={actif ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-full px-3 text-[14px] transition-colors lg:rounded-xl",
                actif ? "bg-noir font-semibold text-white" : "text-gris-600 hover:bg-gris-100 hover:text-noir",
              )}
            >
              <Icone className="size-[18px] shrink-0" aria-hidden />
              <span className="flex-1">{libelle}</span>
              {pastille ? (
                <span className="min-w-[20px] rounded-full bg-accent px-1.5 text-center text-[11px] font-semibold leading-5 text-accent-foreground">
                  {pastille}
                  <span className="sr-only"> nouvelles</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
        <li className="shrink-0 lg:hidden">
          <Link href="/entreprise/offres/nouvelle" className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-noir px-4 text-[14px] font-semibold text-white">
            <Plus className="size-4" aria-hidden /> Publier
          </Link>
        </li>
      </ul>
    </nav>
  );
}
