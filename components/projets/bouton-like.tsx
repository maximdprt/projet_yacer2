"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ThumbsUp } from "lucide-react";
import { basculerLike } from "@/lib/actions/interactions";
import { cn } from "@/lib/utils";

/** « J'aime » : un seul type de réaction, compteur public. Mise à jour optimiste. */
export function BoutonLike({
  projetId,
  aime,
  nbLikes,
  connecte,
}: {
  projetId: string;
  aime: boolean;
  nbLikes: number;
  connecte: boolean;
}) {
  const [etat, setEtat] = useState({ aime, nb: nbLikes });
  const [enCours, demarrer] = useTransition();
  const style = cn(
    "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium hover:bg-fond",
    etat.aime ? "text-violet-texte" : "text-texte-doux",
  );

  if (!connecte) {
    return (
      <Link href="/connexion" className={style}>
        <ThumbsUp className="h-4 w-4" aria-hidden />
        J&apos;aime
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={style}
      aria-pressed={etat.aime}
      disabled={enCours}
      onClick={() =>
        demarrer(async () => {
          const avant = etat;
          const voulu = !etat.aime;
          setEtat({ aime: voulu, nb: etat.nb + (voulu ? 1 : -1) });
          const r = await basculerLike(projetId, voulu);
          if (!r.ok) setEtat(avant);
        })
      }
    >
      <ThumbsUp className={cn("h-4 w-4", etat.aime && "fill-violet-clair")} aria-hidden />
      J&apos;aime
      <span className="sr-only">({etat.nb} au total)</span>
    </button>
  );
}
