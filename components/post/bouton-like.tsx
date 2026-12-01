"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ThumbsUp } from "lucide-react";
import { basculerLike } from "@/lib/actions/interactions";
import { cn } from "@/lib/utils";

/** Style commun des boutons de la barre d'actions d'un post (comme LinkedIn). */
export const styleAction =
  "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2.5 text-sm font-medium text-texte-doux hover:bg-fond active:scale-[0.97] transition";

/** « J'aime » : compteur public, mise à jour optimiste, petit rebond Framer Motion. */
export function BoutonLike({
  projetId,
  aime,
  nbLikes,
  connecte,
  onChange,
}: {
  projetId: string;
  aime: boolean;
  nbLikes: number;
  connecte: boolean;
  onChange?: (aime: boolean, nb: number) => void;
}) {
  const [etat, setEtat] = useState({ aime, nb: nbLikes });
  const [rebond, setRebond] = useState(0);
  const [enCours, demarrer] = useTransition();

  if (!connecte) {
    return (
      <Link href="/connexion" className={styleAction}>
        <ThumbsUp className="h-5 w-5" aria-hidden />
        J&apos;aime
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={cn(styleAction, etat.aime && "text-violet-texte")}
      aria-pressed={etat.aime}
      disabled={enCours}
      onClick={() =>
        demarrer(async () => {
          const avant = etat;
          const voulu = !etat.aime;
          const suivant = { aime: voulu, nb: etat.nb + (voulu ? 1 : -1) };
          setEtat(suivant);
          onChange?.(suivant.aime, suivant.nb);
          if (voulu) setRebond((r) => r + 1);
          const r = await basculerLike(projetId, voulu);
          if (!r.ok) {
            setEtat(avant);
            onChange?.(avant.aime, avant.nb);
          }
        })
      }
    >
      <motion.span
        key={rebond}
        initial={rebond ? { scale: 0.6, rotate: -15 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 12 }}
        className="inline-flex"
      >
        <ThumbsUp className={cn("h-5 w-5", etat.aime && "fill-violet text-violet")} aria-hidden />
      </motion.span>
      J&apos;aime
      <span className="sr-only">({etat.nb} au total)</span>
    </button>
  );
}
