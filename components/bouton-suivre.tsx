"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { basculerSuivi } from "@/lib/actions/interactions";
import { cn } from "@/lib/utils";

/** Bouton « Suivre » (abonnement à sens unique). Déconnecté : renvoie vers la connexion. */
export function BoutonSuivre({
  suiviId,
  suitDeja,
  connecte,
  className,
}: {
  suiviId: string;
  suitDeja: boolean;
  connecte: boolean;
  className?: string;
}) {
  const [suit, setSuit] = useState(suitDeja);
  const [enCours, demarrer] = useTransition();
  const style = cn(
    "inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium transition-colors",
    suit ? "text-texte-doux hover:bg-fond" : "text-violet-texte hover:bg-violet-clair",
    className,
  );

  if (!connecte) {
    return (
      <Link href="/connexion" className={style}>
        <Plus className="h-4 w-4" aria-hidden />
        Suivre
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={style}
      disabled={enCours}
      aria-pressed={suit}
      onClick={() =>
        demarrer(async () => {
          const voulu = !suit;
          setSuit(voulu);
          const r = await basculerSuivi(suiviId, voulu);
          if (!r.ok) setSuit(!voulu);
        })
      }
    >
      {suit ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
      {suit ? "Suivi" : "Suivre"}
    </button>
  );
}
