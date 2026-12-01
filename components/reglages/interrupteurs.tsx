"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changerReglage } from "@/lib/actions/reglages";
import { cn } from "@/lib/utils";

type Champ = "lecture_auto" | "visible_recruteurs" | "afficher_en_ligne";

/** Un interrupteur accessible (role="switch") enregistré tout de suite, avec retour en arrière si refus. */
export function Interrupteur({ champ, initial, titre, aide }: { champ: Champ; initial: boolean; titre: string; aide: string }) {
  const [actif, setActif] = useState(initial);
  const [enCours, demarrer] = useTransition();

  function basculer() {
    const suivant = !actif;
    setActif(suivant);
    demarrer(async () => {
      const r = await changerReglage({ champ, valeur: suivant });
      if (!r.ok) {
        setActif(!suivant);
        toast.error(r.erreur);
      }
    });
  }

  return (
    <div className="flex items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-medium text-noir">{titre}</p>
        <p className="text-[13px] text-gris-500">{aide}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={actif}
        aria-label={titre}
        disabled={enCours}
        onClick={basculer}
        className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", actif ? "bg-noir" : "bg-gris-200")}
      >
        <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-[left]", actif ? "left-6" : "left-1")} />
      </button>
    </div>
  );
}
