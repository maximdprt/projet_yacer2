"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Compass, Home, MessageCircle } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Pastille } from "@/components/temps-reel/compteurs";
import { cn } from "@/lib/utils";

type Moi = { id: string; prenom: string; nom: string; avatar_url: string | null; pseudo: string };

/**
 * Barre de navigation du bas (téléphone, 72 px) : Explorer, Opportunités, Accueil (au centre),
 * Messages (pastille orange des non-lus), Profil (mon avatar). Pas de bouton « + ».
 * L'onglet actif a son icône dans une capsule noire de 44 × 30 px et son libellé en gras.
 */
export function NavBas({ moi, nbMessages }: { moi: Moi; nbMessages: number }) {
  const chemin = usePathname();
  // Écrans plein page sans barre du bas : créer un post, une conversation ouverte.
  if (chemin.startsWith("/creer") || /^\/messages\/.+/.test(chemin)) return null;
  const onglets = [
    { href: "/explorer", libelle: "Explorer", icone: Compass, actif: chemin.startsWith("/explorer") },
    { href: "/opportunites", libelle: "Opportunités", icone: Briefcase, actif: chemin.startsWith("/opportunites") },
    { href: "/accueil", libelle: "Accueil", icone: Home, actif: chemin === "/accueil" || chemin.startsWith("/creer") || chemin.startsWith("/notifications") },
    { href: "/messages", libelle: "Messages", icone: MessageCircle, actif: chemin.startsWith("/messages"), messages: true },
    { href: "/profil", libelle: "Profil", actif: chemin.startsWith("/profil") || chemin === `/in/${moi.pseudo}` || chemin.startsWith("/reglages") },
  ];
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid h-[72px] max-w-md grid-cols-5">
        {onglets.map(({ href, libelle, icone: Icone, actif, messages }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={actif ? "page" : undefined}
              className="flex h-full flex-col items-center justify-center gap-1 text-[11px]"
            >
              <span className={cn("relative flex h-[30px] w-[44px] items-center justify-center rounded-full", actif ? "bg-noir text-white" : "text-gris-600")}>
                {Icone ? <Icone className="size-[21px]" strokeWidth={actif ? 2.4 : 2} aria-hidden /> : <Avatar profil={moi} taille={24} className={actif ? "ring-2 ring-white" : ""} />}
                {messages && <Pastille cle="messages" initial={nbMessages} />}
              </span>
              <span className={cn(actif ? "font-semibold text-noir" : "text-gris-500")}>{libelle}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
