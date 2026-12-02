import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Démo indisponible" };

/** Affichée si le serveur n'arrive pas à ouvrir le compte de démo (secret manquant ou démo à recharger). */
export default function PageDemoIndisponible() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
      {/* Le logo animé (le curseur du terminal clignote) */}
      <Image src="/marque/sezam-logo-anime.gif" alt="" width={88} height={88} unoptimized className="rounded-[22px]" />
      <h1 className="mt-6 text-[22px] font-semibold">La démo est momentanément fermée</h1>
      <p className="mt-2 text-[15px] text-gris-600">
        Le serveur n&apos;arrive pas à ouvrir le compte de démonstration. Réessaie dans quelques instants.
      </p>
      <Link href="/accueil" className="mt-6 inline-flex h-11 items-center rounded-full bg-noir px-6 text-[14px] font-semibold text-white">
        Réessayer
      </Link>
      <p className="mt-8 text-[12.5px] text-gris-400">Équipe : vérifier DEMO_MOT_DE_PASSE et relancer « npm run demo:charger ».</p>
    </div>
  );
}
