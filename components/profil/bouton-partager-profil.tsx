"use client";
import { partagerLien } from "@/components/post/partager";

/** « Partager le profil » : partage natif du téléphone ou copie du lien. */
export function BoutonPartagerProfil({ pseudo, prenom }: { pseudo: string; prenom: string }) {
  return (
    <button
      type="button"
      onClick={() => partagerLien(`/in/${pseudo}`, `Profil de ${prenom} sur sezam`)}
      className="flex h-11 items-center justify-center rounded-full border border-border bg-white text-[14px] font-semibold hover:border-noir"
    >
      Partager le profil
    </button>
  );
}
