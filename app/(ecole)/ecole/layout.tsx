import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getMoi } from "@/lib/auth";
import { getEspaceEcole, type StatsEcole } from "@/lib/ecole";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { NomSezam } from "@/components/marque";
import { Avatar } from "@/components/avatar";
import { MenuEcole } from "@/components/ecole/menu-ecole";

export const metadata: Metadata = { title: { default: "Espace école", template: "%s · Espace école" } };

/**
 * Gabarit de l'espace école (section 7.2) : barre du haut « sezam | Espace école » avec
 * l'identité du compte à droite, menu à gauche de 220 px, contenu fluide.
 * Réservé aux admins d'une école ; les autres voient un message et un lien vers l'Accueil.
 */
export default async function GabaritEcole({ children }: { children: React.ReactNode }) {
  const espace = await getEspaceEcole();

  if (!espace) {
    const moi = await getMoi();
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
        <NomSezam />
        <h1 className="mt-8 text-[20px] font-semibold">Espace réservé aux écoles</h1>
        <p className="mt-2 max-w-sm text-[14px] text-gris-500">
          {moi
            ? "Ton compte n'administre aucune école. L'espace école sert aux écoles à suivre et certifier leurs élèves."
            : "Connecte-toi avec le compte d'une école pour ouvrir cet espace."}
        </p>
        <Link href="/accueil" className="mt-6 inline-flex h-11 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
          Retour au réseau
        </Link>
      </div>
    );
  }

  const { moi, ecole } = espace;
  const supabase = await creerClientServeur();
  const { data } = await supabase.rpc("stats_ecole", { p_ecole: ecole.id });
  const aValider = (data as StatsEcole[] | null)?.[0]?.a_valider ?? 0;

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
          <Link href="/ecole" className="flex items-center gap-3" aria-label="Tableau de bord de l'espace école">
            <NomSezam />
            <span className="hidden h-5 w-px bg-gris-200 min-[400px]:block" aria-hidden />
            <span className="hidden text-[15px] font-medium text-gris-600 min-[400px]:inline">Espace école</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/accueil"
              aria-label="Retour au réseau"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-2.5 text-[13px] font-medium text-noir hover:bg-gris-100 sm:px-3.5"
            >
              <ArrowLeft className="size-4" aria-hidden />
              <span className="hidden sm:inline">Retour au réseau</span>
            </Link>
            <div className="flex items-center gap-2 pl-1">
              <div className="hidden text-right md:block">
                <p className="text-[13px] font-semibold leading-tight">
                  {moi.prenom} {moi.nom}
                </p>
                <p className="text-[12px] leading-tight text-gris-500">Admin · {ecole.nom}</p>
              </div>
              <Avatar profil={moi} taille={34} />
            </div>
          </div>
        </div>
        <div className="border-t border-border lg:hidden">
          <MenuEcole aValider={aValider} />
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-8 lg:px-6">
        <aside className="sticky top-14 hidden h-[calc(100dvh-56px)] w-[220px] shrink-0 flex-col py-6 lg:flex">
          <MenuEcole aValider={aValider} />
        </aside>
        <main id="contenu" className="min-w-0 flex-1 px-4 py-5 lg:px-0 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
