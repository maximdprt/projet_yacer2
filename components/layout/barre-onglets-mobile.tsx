"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Home, MessageSquareText, PlusSquare, Users } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Barre d'onglets en bas sur mobile, comme l'app LinkedIn :
 * Accueil, Réseau, Publier, Notifications, Messagerie.
 */
export function BarreOngletsMobile({ notifications, messages }: { notifications: number; messages: number }) {
  const chemin = usePathname();
  const onglets = [
    { href: "/fil", libelle: "Accueil", icone: Home, pastille: 0 },
    { href: "/reseau", libelle: "Réseau", icone: Users, pastille: 0 },
    { href: "/fil?composer=1", libelle: "Publier", icone: PlusSquare, pastille: 0 },
    { href: "/notifications", libelle: "Notifications", icone: Bell, pastille: notifications },
    { href: "/messagerie", libelle: "Messagerie", icone: MessageSquareText, pastille: messages },
  ];
  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-bordure bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {onglets.map(({ href, libelle, icone: Icone, pastille }) => {
        const base = href.split("?")[0];
        const actif = libelle !== "Publier" && (chemin === base || chemin.startsWith(base + "/"));
        return (
          <Link
            key={libelle}
            href={href}
            aria-current={actif ? "page" : undefined}
            className={cn("flex flex-1 flex-col items-center py-2 text-[11px]", actif ? "text-texte" : "text-texte-doux")}
          >
            <span className="relative">
              <Icone className="h-6 w-6" aria-hidden />
              {pastille > 0 && (
                <span aria-hidden className="absolute -right-2 -top-1 min-w-[16px] rounded-full bg-alerte px-1 text-center text-[10px] leading-4 text-white">
                  {pastille > 99 ? "99+" : pastille}
                </span>
              )}
            </span>
            {libelle}
          </Link>
        );
      })}
    </nav>
  );
}
