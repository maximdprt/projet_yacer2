import Link from "next/link";
import { APP_NAME } from "@/lib/config";

/** Pied de page avec les liens légaux (présent sur toutes les pages). */
export function PiedDePage() {
  return (
    <footer className="mt-12 border-t border-bordure bg-white">
      <div className="mx-auto flex max-w-[1128px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-texte-doux">
        <span className="font-medium text-texte">{APP_NAME}</span>
        <Link href="/comment-ca-marche" className="hover:text-texte hover:underline">Comment ça marche</Link>
        <Link href="/regles" className="hover:text-texte hover:underline">Règles</Link>
        <Link href="/confidentialite" className="hover:text-texte hover:underline">Confidentialité</Link>
        <Link href="/mentions-legales" className="hover:text-texte hover:underline">Mentions légales</Link>
        <span className="ml-auto">Gratuit pour les juniors, toujours.</span>
      </div>
    </footer>
  );
}
