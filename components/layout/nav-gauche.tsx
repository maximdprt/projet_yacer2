"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Bell, Briefcase, Building2, Compass, Home, LogOut, MessageCircle, Plus, School, Settings, User } from "lucide-react";
import { NomSezam } from "@/components/marque";
import { Avatar } from "@/components/avatar";
import { Pastille } from "@/components/temps-reel/compteurs";
import { seDeconnecter } from "@/lib/actions/auth";
import { CONNEXION_ACTIVE } from "@/lib/demo";
import { cn } from "@/lib/utils";

type Moi = { id: string; prenom: string; nom: string; avatar_url: string | null; pseudo: string; titre: string | null };

/**
 * Navigation verticale de la version ordinateur (240 px, section 8) : le nom, les liens,
 * le bouton noir « Créer un post », et l'accès à l'espace entreprise ou école.
 */
export function NavGauche({
  moi,
  nbMessages,
  nbNotifications,
  espace,
}: {
  moi: Moi;
  nbMessages: number;
  nbNotifications: number;
  espace: "entreprise" | "ecole" | null;
}) {
  const chemin = usePathname();
  const liens = [
    { href: "/accueil", libelle: "Accueil", icone: Home, actif: chemin === "/accueil" },
    { href: "/explorer", libelle: "Explorer", icone: Compass, actif: chemin.startsWith("/explorer") },
    { href: "/opportunites", libelle: "Opportunités", icone: Briefcase, actif: chemin.startsWith("/opportunites") },
    { href: "/messages", libelle: "Messages", icone: MessageCircle, actif: chemin.startsWith("/messages"), cle: "messages" as const, n: nbMessages },
    { href: "/notifications", libelle: "Notifications", icone: Bell, actif: chemin.startsWith("/notifications"), cle: "notifications" as const, n: nbNotifications },
    { href: "/profil", libelle: "Profil", icone: User, actif: chemin.startsWith("/profil") || chemin === `/in/${moi.pseudo}` },
  ];
  return (
    <aside className="sticky top-0 hidden h-dvh w-[240px] shrink-0 flex-col px-4 py-6 lg:flex">
      <Link href="/accueil" className="px-3" aria-label="Accueil sezam">
        <NomSezam className="text-[26px]" />
      </Link>
      <nav aria-label="Navigation principale" className="mt-8 flex flex-col gap-1">
        {liens.map(({ href, libelle, icone: Icone, actif, cle, n }) => (
          <Link
            key={href}
            href={href}
            aria-current={actif ? "page" : undefined}
            className={cn("flex min-h-11 items-center gap-3 rounded-full px-3 text-[15px] transition-colors hover:bg-gris-100", actif ? "font-semibold text-noir" : "text-gris-600")}
          >
            <span className={cn("relative flex h-[30px] w-[44px] items-center justify-center rounded-full", actif && "bg-noir text-white")}>
              <Icone className="size-5" strokeWidth={actif ? 2.4 : 2} aria-hidden />
              {cle && <Pastille cle={cle} initial={n ?? 0} />}
            </span>
            {libelle}
          </Link>
        ))}
        {espace && (
          <Link
            href={`/${espace}`}
            className="mt-2 flex min-h-11 items-center gap-3 rounded-full border border-border px-3 text-[14px] font-medium text-noir hover:bg-gris-100"
          >
            <span className="flex h-[30px] w-[44px] items-center justify-center">
              {espace === "entreprise" ? <Building2 className="size-5" aria-hidden /> : <School className="size-5" aria-hidden />}
            </span>
            {espace === "entreprise" ? "Espace entreprise" : "Espace école"}
          </Link>
        )}
      </nav>
      <Link
        href="/creer"
        className="mt-6 flex h-12 items-center justify-center gap-2 rounded-full bg-noir text-[15px] font-semibold text-white hover:bg-noir/85"
      >
        <Plus className="size-5" aria-hidden /> Créer un post
      </Link>
      <div className="mt-auto flex items-center gap-2 rounded-xl px-2 py-2">
        <Avatar profil={moi} taille={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">
            {moi.prenom} {moi.nom}
          </p>
          <p className="truncate font-mono text-[12px] text-gris-500">@{moi.pseudo}</p>
        </div>
        <Link href="/reglages" aria-label="Réglages" className="flex size-9 items-center justify-center rounded-full hover:bg-gris-100">
          <Settings className="size-[18px]" aria-hidden />
        </Link>
        {CONNEXION_ACTIVE ? (
          <form action={seDeconnecter}>
            <button type="submit" aria-label="Se déconnecter" className="flex size-9 items-center justify-center rounded-full hover:bg-gris-100">
              <LogOut className="size-[18px]" aria-hidden />
            </button>
          </form>
        ) : (
          // Démo : pas de déconnexion, on change de compte (étudiante, recruteur, école).
          <Link href="/reglages#compte-demo" aria-label="Changer de compte de démo" title="Changer de compte de démo" className="flex size-9 items-center justify-center rounded-full hover:bg-gris-100">
            <ArrowLeftRight className="size-[18px]" aria-hidden />
          </Link>
        )}
      </div>
    </aside>
  );
}
