import Link from "next/link";
import { NomSezam } from "@/components/marque";

/** Gabarit des pages publiques (connexion, inscription, pages légales). */
export default function GabaritPublic({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-5">
        <Link href="/" aria-label="Accueil sezam">
          <NomSezam />
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap gap-x-5 gap-y-2 px-5 py-6 text-[13px] text-gris-500">
        <Link href="/comment-ca-marche" className="hover:text-noir">Comment ça marche</Link>
        <Link href="/regles" className="hover:text-noir">Règles</Link>
        <Link href="/confidentialite" className="hover:text-noir">Confidentialité</Link>
        <span>Gratuit pour les candidats · Sans IA · Hébergé dans l&apos;UE</span>
      </footer>
    </div>
  );
}
