"use client";
import { motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { FENETRE_NOUVEAU, fermerFenetre, reduireFenetre, remplacerFenetre } from "@/lib/realtime/fenetres";
import { cn } from "@/lib/utils";
import type { MonProfil } from "@/lib/types";
import { Discussion } from "./discussion";
import { NouveauMessage } from "./nouveau-message";

/**
 * Fenêtre de discussion ancrée à gauche du panneau « Messagerie »
 * (environ 336 × 400 px ; réduite, seul l'en-tête reste visible).
 */
export function FenetreDiscussion({ id, moi, reduite }: { id: string; moi: MonProfil; reduite: boolean }) {
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.18 }}
      aria-label={id === FENETRE_NOUVEAU ? "Nouveau message" : "Conversation"}
      className={cn(
        "flex w-[336px] flex-col overflow-hidden rounded-t-[12px] border border-b-0 border-bordure bg-white shadow-[0_0_12px_rgba(0,0,0,0.12)]",
        reduite ? "h-12" : "h-[400px]",
      )}
    >
      {id === FENETRE_NOUVEAU ? (
        <>
          <div
            className="flex h-12 shrink-0 cursor-pointer items-center gap-2 border-b border-bordure px-3"
            onClick={() => reduireFenetre(id)}
          >
            <h2 className="flex-1 text-sm font-medium">Nouveau message</h2>
            <button
              type="button"
              aria-label={reduite ? "Agrandir" : "Réduire"}
              onClick={(e) => {
                e.stopPropagation();
                reduireFenetre(id);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond"
            >
              <ChevronDown className={cn("h-5 w-5", reduite && "rotate-180")} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Fermer"
              onClick={(e) => {
                e.stopPropagation();
                fermerFenetre(id);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {!reduite && <NouveauMessage onConversation={(conv) => remplacerFenetre(FENETRE_NOUVEAU, conv)} />}
        </>
      ) : (
        <Discussion
          conversationId={id}
          moi={moi}
          variante="fenetre"
          reduite={reduite}
          onReduire={() => reduireFenetre(id)}
          onFermer={() => fermerFenetre(id)}
        />
      )}
    </motion.section>
  );
}
