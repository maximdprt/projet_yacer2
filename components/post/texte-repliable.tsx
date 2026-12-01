"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Texte coupé à N lignes avec « …voir plus » (seulement s'il dépasse vraiment). */
export function TexteRepliable({ texte, lignes = 3, className, sombre = false }: { texte: string; lignes?: number; className?: string; sombre?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const [depasse, setDepasse] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setDepasse(el.scrollHeight > el.clientHeight + 2);
  }, [texte]);

  return (
    <div className={className}>
      <p
        ref={ref}
        className={cn("whitespace-pre-line break-words text-[14px] leading-[1.5]", !ouvert && "overflow-hidden")}
        style={ouvert ? undefined : { display: "-webkit-box", WebkitLineClamp: lignes, WebkitBoxOrient: "vertical" }}
      >
        {texte}
      </p>
      {depasse && !ouvert && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOuvert(true);
          }}
          className={cn("mt-0.5 text-[14px] font-medium", sombre ? "text-white/80" : "text-gris-500 hover:text-noir")}
        >
          …voir plus
        </button>
      )}
    </div>
  );
}
