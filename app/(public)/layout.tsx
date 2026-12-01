import { getMonProfil } from "@/lib/auth";
import { BarreHaut } from "@/components/layout/barre-haut";
import { PiedDePage } from "@/components/layout/pied-de-page";

/** Mise en page des pages publiques (accueil, profils, projets, pages légales). */
export default async function LayoutPublic({ children }: { children: React.ReactNode }) {
  const moi = await getMonProfil();
  return (
    <>
      <BarreHaut moi={moi} />
      <main id="contenu" className="mx-auto max-w-[1128px] px-4 pb-24 pt-6 md:pb-10">
        {children}
      </main>
      <PiedDePage />
    </>
  );
}
