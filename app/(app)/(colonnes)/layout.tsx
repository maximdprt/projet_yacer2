import { getMoi } from "@/lib/auth";
import { ColonneDroite } from "@/components/layout/colonne-droite";

/** Colonne centrale (600 px maximum) et colonne de droite (320 px, à partir de 1280 px). */
export default async function GabaritColonnes({ children }: { children: React.ReactNode }) {
  const moi = await getMoi();
  return (
    <div className="flex justify-center gap-6">
      <main id="contenu" className="w-full min-w-0 max-w-[600px] lg:py-4">
        {children}
      </main>
      {moi && <ColonneDroite moi={moi} />}
    </div>
  );
}
