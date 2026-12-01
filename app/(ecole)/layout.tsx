import { redirect } from "next/navigation";
import { exigerProfil, getEcoleAdministree } from "@/lib/auth";
import { BarreHaut } from "@/components/layout/barre-haut";
import { PiedDePage } from "@/components/layout/pied-de-page";

/** Espace école : réservé aux administrateurs d'une école (table ecole_admins). */
export default async function LayoutEcole({ children }: { children: React.ReactNode }) {
  const moi = await exigerProfil();
  const ecoleId = await getEcoleAdministree();
  if (!ecoleId) redirect("/fil");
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
