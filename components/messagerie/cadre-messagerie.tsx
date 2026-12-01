"use client";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Cadre de la messagerie :
 * - téléphone : la liste seule sur /messages, la conversation seule (plein écran) sur /messages/[id] ;
 * - ordinateur (≥ 1024 px) : deux volets côte à côte, la liste (360 px) et la conversation.
 */
export function CadreMessagerie({ liste, children }: { liste: React.ReactNode; children: React.ReactNode }) {
  const chemin = usePathname();
  const enConversation = /^\/messages\/.+/.test(chemin);
  return (
    <div className="lg:h-dvh lg:py-4">
      <div className="flex h-full overflow-hidden bg-white lg:rounded-2xl lg:border lg:border-border">
        <section
          aria-label="Conversations"
          className={cn("w-full min-w-0 flex-col lg:flex lg:w-[360px] lg:shrink-0 lg:border-r lg:border-border", enConversation ? "hidden" : "flex")}
        >
          {liste}
        </section>
        <div className={cn("min-w-0 flex-1 lg:flex lg:flex-col", enConversation ? "flex flex-col" : "hidden")}>{children}</div>
      </div>
    </div>
  );
}
