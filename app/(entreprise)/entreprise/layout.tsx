import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { exigerMoi } from "@/lib/auth";
import { getEspaceEntreprise } from "@/lib/entreprise";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { NomSezam } from "@/components/marque";
import { Avatar } from "@/components/avatar";
import { MenuEntreprise } from "@/components/entreprise/menu-entreprise";

export const metadata: Metadata = { title: { default: "Espace entreprise", template: "%s · Espace entreprise" } };

/**
 * Gabarit de l'espace entreprise (section 7) : barre du haut « sezam | Espace entreprise »
 * avec l'identité du compte à droite, menu à gauche de 220 px, contenu fluide.
 * Réservé aux recruteurs (membres rattachés à une page entreprise).
 */
export default async function GabaritEntreprise({ children }: { children: React.ReactNode }) {
  const [moi, espace] = await Promise.all([exigerMoi(), getEspaceEntreprise()]);

  if (!espace) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <NomSezam />
        <h1 className="text-[20px] font-semibold">Espace réservé aux recruteurs</h1>
        <p className="max-w-sm text-[14px] text-gris-500">
          Cet espace sert aux entreprises à publier leurs offres et à traiter les candidatures. Ton compte n&apos;est rattaché à aucune
          entreprise.
        </p>
        <Link href="/accueil" className="flex h-11 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
          Retour au réseau
        </Link>
      </div>
    );
  }

  const supabase = await creerClientServeur();
  const { count } = await supabase
    .from("candidatures")
    .select("id, offres!inner(entreprise_id)", { count: "exact", head: true })
    .eq("statut", "envoyee")
    .eq("offres.entreprise_id", espace.entreprise.id);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-white px-4">
        <Link href="/entreprise" className="flex items-center gap-3" aria-label="Espace entreprise sezam">
          <NomSezam />
          <span className="h-5 w-px bg-gris-200" aria-hidden />
          <span className="hidden text-[15px] font-medium text-gris-600 sm:inline">Espace entreprise</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/accueil"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] font-medium hover:border-noir md:flex"
          >
            <ArrowLeft className="size-4" aria-hidden /> Retour au réseau
          </Link>
          <div className="flex items-center gap-2 pl-1">
            <Avatar profil={{ id: espace.entreprise.id, nom: espace.entreprise.nom, logo_url: espace.entreprise.logo_url }} taille={32} carre />
            <div className="hidden min-w-0 leading-tight sm:block">
              <p className="truncate text-[13px] font-semibold">{espace.entreprise.nom}</p>
              <p className="truncate text-[12px] text-gris-500">
                {moi.prenom} {moi.nom}
              </p>
            </div>
            <Link href="/accueil" aria-label="Retour au réseau" className="md:hidden">
              <Avatar profil={moi} taille={32} />
            </Link>
          </div>
        </div>
      </header>
      <div className="lg:flex">
        <MenuEntreprise nbNouvelles={count ?? 0} />
        <main id="contenu" className="min-w-0 flex-1 px-4 py-5 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
