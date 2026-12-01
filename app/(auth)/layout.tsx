import Link from "next/link";
import { APP_NAME, PROMESSE } from "@/lib/config";
import { PiedDePage } from "@/components/layout/pied-de-page";

/** Mise en page sobre pour la connexion et l'inscription. */
export default function LayoutAuth({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-bordure bg-white">
        <div className="mx-auto flex h-14 max-w-[1128px] items-center px-4">
          <Link href="/" className="rounded-md bg-violet px-2 py-1 text-sm font-medium text-white">{APP_NAME}</Link>
          <span className="ml-3 hidden text-sm text-texte-doux sm:block">{PROMESSE}</span>
        </div>
      </header>
      <main id="contenu" className="mx-auto max-w-[560px] px-4 py-10">{children}</main>
      <PiedDePage />
    </>
  );
}
