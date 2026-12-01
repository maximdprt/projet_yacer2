"use client";
import { Link2, MoreHorizontal } from "lucide-react";
import { styleBouton } from "@/components/ui/button";
import { BoutonSignaler } from "@/components/signaler";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** Bouton « Plus » du profil : Copier le lien du profil, Signaler. */
export function MenuPlusProfil({ pseudo, profilId, connecte }: { pseudo: string; profilId: string; connecte: boolean }) {
  const toast = useToast();

  async function copierLien() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/in/${pseudo}`);
      toast("Lien du profil copié");
    } catch {
      toast("Copie impossible", "erreur");
    }
  }

  return (
    <details className="relative">
      <summary className={cn(styleBouton({ variante: "secondaire" }), "cursor-pointer list-none")} aria-label="Plus d'actions">
        <MoreHorizontal className="h-4 w-4" aria-hidden />
        Plus
      </summary>
      <div className="absolute left-0 z-20 mt-2 w-56 rounded-[16px] border border-bordure bg-white p-2 text-sm shadow-lg">
        <button type="button" onClick={copierLien} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-fond">
          <Link2 className="h-4 w-4" aria-hidden />
          Copier le lien du profil
        </button>
        {connecte && (
          <div className="px-1 py-1">
            <BoutonSignaler cibleType="profil" cibleId={profilId} />
          </div>
        )}
      </div>
    </details>
  );
}
