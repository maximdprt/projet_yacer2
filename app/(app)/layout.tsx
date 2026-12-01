import { exigerProfil } from "@/lib/auth";
import { BarreHaut } from "@/components/layout/barre-haut";
import { PiedDePage } from "@/components/layout/pied-de-page";
import { marquerActivite } from "@/lib/actions/session";

/**
 * Mise en page de l'espace connecté : exige un membre inscrit,
 * met à jour sa dernière activité (sert au tri « Plus récents » et à la conservation).
 */
export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const moi = await exigerProfil();
  await marquerActivite();
  return (
    <>
      <BarreHaut moi={moi} />
      <main id="contenu" className="mx-auto max-w-[1128px] px-4 py-6">
        {children}
      </main>
      <PiedDePage />
    </>
  );
}
