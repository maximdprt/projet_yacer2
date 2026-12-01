import { Check } from "lucide-react";
import { changerCompteDemo } from "@/lib/actions/demo";
import { COMPTES_DEMO, type CompteDemo } from "@/lib/demo";
import { cn } from "@/lib/utils";

/**
 * Choix du compte de démo : l'étudiante (Léa), le recruteur (Karim, Ubisoft) ou l'admin d'école
 * (Camille, Eugenia School). Chaque bouton est un petit formulaire qui appelle l'action serveur.
 */
export function ChoixCompteDemo({ actuel }: { actuel: string | null }) {
  return (
    <ul className="space-y-2">
      {(Object.keys(COMPTES_DEMO) as CompteDemo[]).map((cle) => {
        const c = COMPTES_DEMO[cle];
        const estActuel = actuel === c.email;
        return (
          <li key={cle}>
            <form action={changerCompteDemo}>
              <input type="hidden" name="compte" value={cle} />
              <button
                type="submit"
                disabled={estActuel}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors",
                  estActuel ? "border-noir bg-gris-50" : "border-border bg-white hover:border-noir",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold text-noir">{c.nom}</span>
                  <span className="block text-[13px] text-gris-500">{c.role}</span>
                </span>
                {estActuel ? (
                  <span className="flex items-center gap-1 text-[12.5px] font-medium text-noir">
                    <Check className="size-4" aria-hidden /> Compte actuel
                  </span>
                ) : (
                  <span className="text-[12.5px] font-medium text-gris-600">Utiliser</span>
                )}
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
