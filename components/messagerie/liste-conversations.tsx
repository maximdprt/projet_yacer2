"use client";
import { MessageSquareText, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useConversationsFiltrees, useListeConversations, type FiltreConversations } from "@/lib/realtime/conversations";
import { cn } from "@/lib/utils";
import { LigneConversation } from "./ligne-conversation";

export const LIBELLES_FILTRES: Record<FiltreConversations, string> = {
  tous: "Tous",
  non_lus: "Non lus",
  recruteurs: "Recruteurs",
  archives: "Archivés",
};

/**
 * Liste des conversations avec « Rechercher dans les messages » et les filtres
 * Tous / Non lus / Recruteurs / Archivés. Utilisée par le panneau ancré
 * (onOuvrir → fenêtre) et par la page /messagerie (lienVers → navigation).
 */
export function ListeConversations({
  moiId,
  filtre,
  onFiltre,
  selection,
  onOuvrir,
  lienVers,
  className,
}: {
  moiId: string;
  filtre: FiltreConversations;
  onFiltre: (f: FiltreConversations) => void;
  selection?: string | null;
  onOuvrir?: (conversationId: string) => void;
  lienVers?: (conversationId: string) => string;
  className?: string;
}) {
  const { lignes, chargement, recharger } = useListeConversations(moiId);
  const [recherche, setRecherche] = useState("");
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const visibles = useConversationsFiltrees(lignes, filtre, recherche);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex items-center gap-2 border-b border-bordure px-3 py-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-texte-doux" aria-hidden />
          <label className="sr-only" htmlFor={`recherche-messages-${lienVers ? "page" : "panneau"}`}>
            Rechercher dans les messages
          </label>
          <input
            id={`recherche-messages-${lienVers ? "page" : "panneau"}`}
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher dans les messages"
            className="h-8 w-full rounded-[6px] bg-[#edf3f8] pl-8 pr-2 text-sm placeholder:text-texte-doux focus-visible:bg-white"
          />
        </div>
        <button
          type="button"
          aria-label="Filtres"
          aria-expanded={filtresOuverts}
          onClick={() => setFiltresOuverts((o) => !o)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full hover:bg-fond",
            filtre !== "tous" ? "text-vert-texte" : "text-texte-doux",
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {(filtresOuverts || filtre !== "tous" || lienVers) && (
        <div role="group" aria-label="Filtrer les conversations" className="flex flex-wrap gap-1.5 border-b border-bordure px-3 py-2">
          {(Object.keys(LIBELLES_FILTRES) as FiltreConversations[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filtre === f}
              onClick={() => onFiltre(f)}
              className={cn(
                "rounded-full border px-3 py-0.5 text-xs font-medium",
                filtre === f ? "border-vert bg-vert text-white" : "border-bordure text-texte-doux hover:border-texte-doux",
              )}
            >
              {LIBELLES_FILTRES[f]}
            </button>
          ))}
        </div>
      )}

      <ul className="min-h-0 flex-1 overflow-y-auto" aria-label="Conversations">
        {chargement &&
          Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-3">
              <span className="squelette h-14 w-14 rounded-full" />
              <span className="flex-1 space-y-2">
                <span className="squelette block h-3 w-1/2" />
                <span className="squelette block h-3 w-3/4" />
              </span>
            </li>
          ))}
        {!chargement && visibles.length === 0 && (
          <li className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-texte-doux">
            <MessageSquareText className="h-8 w-8 text-violet" aria-hidden />
            {recherche || filtre !== "tous"
              ? "Aucune conversation ne correspond."
              : "Pas encore de message. Un conseil sur un projet est souvent le début d'une belle discussion."}
          </li>
        )}
        {visibles.map((l) => (
          <LigneConversation
            key={l.conversation_id}
            ligne={l}
            actif={selection === l.conversation_id}
            href={lienVers?.(l.conversation_id)}
            onOuvrir={onOuvrir ? () => onOuvrir(l.conversation_id) : undefined}
            onChange={() => void recharger()}
          />
        ))}
      </ul>
    </div>
  );
}
