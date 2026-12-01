"use client";
import { useState } from "react";
import { MessageSquareText, SquarePen } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePresence } from "@/lib/realtime/presence";
import type { FiltreConversations } from "@/lib/realtime/conversations";
import { cn } from "@/lib/utils";
import type { MonProfil } from "@/lib/types";
import { Discussion } from "./discussion";
import { ListeConversations } from "./liste-conversations";
import { NouveauMessage } from "./nouveau-message";

/**
 * Page complète /messagerie, comme LinkedIn : la liste à gauche (mêmes filtres et
 * même recherche que le panneau), la conversation à droite, en grand.
 * Sur mobile : une seule colonne (la liste, ou la conversation ouverte).
 */
export function VueMessagerie({ moi, conversationId }: { moi: MonProfil; conversationId: string | null }) {
  const router = useRouter();
  const [filtre, setFiltre] = useState<FiltreConversations>("tous");
  const [nouveau, setNouveau] = useState(false);
  // Le panneau ancré est masqué sur cette page : on annonce la présence ici.
  usePresence(moi);

  return (
    <div className="overflow-hidden border-bordure bg-white sm:rounded-[16px] sm:border">
      <div className="grid h-[calc(100dvh-52px-64px)] md:h-[calc(100dvh-52px-48px)] md:grid-cols-[minmax(280px,360px)_1fr]">
        <section
          aria-label="Conversations"
          className={cn("flex min-h-0 flex-col border-r border-bordure", conversationId || nouveau ? "hidden md:flex" : "flex")}
        >
          <div className="flex items-center justify-between border-b border-bordure px-4 py-3">
            <h1 className="text-base font-medium">Messagerie</h1>
            <button
              type="button"
              aria-label="Nouveau message"
              onClick={() => setNouveau(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
            >
              <SquarePen className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <ListeConversations
            moiId={moi.id}
            filtre={filtre}
            onFiltre={setFiltre}
            selection={conversationId}
            lienVers={(id) => `/messagerie/${id}`}
            className="min-h-0 flex-1"
          />
        </section>

        <section
          aria-label="Conversation"
          className={cn("min-h-0", conversationId || nouveau ? "flex flex-col" : "hidden md:flex md:flex-col")}
        >
          {nouveau ? (
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex items-center justify-between border-b border-bordure px-4 py-3">
                <h2 className="text-base font-medium">Nouveau message</h2>
                <button type="button" onClick={() => setNouveau(false)} className="text-sm text-texte-doux hover:text-texte">
                  Annuler
                </button>
              </div>
              <NouveauMessage
                onConversation={(id) => {
                  setNouveau(false);
                  router.push(`/messagerie/${id}`);
                }}
              />
            </div>
          ) : conversationId ? (
            <Discussion key={conversationId} conversationId={conversationId} moi={moi} variante="page" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-texte-doux">
              <MessageSquareText className="h-10 w-10 text-violet" aria-hidden />
              <p className="max-w-xs text-sm">Choisis une conversation, ou écris à quelqu&apos;un qui a relu ton projet.</p>
              <button
                type="button"
                onClick={() => setNouveau(true)}
                className="rounded-full border border-violet px-4 py-1.5 text-sm font-medium text-violet-texte hover:bg-violet-clair"
              >
                Nouveau message
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
