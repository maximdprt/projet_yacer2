"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

/** Texte du post avec « voir plus » au-delà de quelques lignes. Texte brut uniquement. */
export function TexteDepliable({ texte, limite = 280 }: { texte: string; limite?: number }) {
  const [deplie, setDeplie] = useState(false);
  const long = texte.length > limite;
  const affiche = !long || deplie ? texte : texte.slice(0, limite).trimEnd() + "…";
  return (
    <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-texte">
      {affiche}
      {long && (
        <button
          type="button"
          onClick={() => setDeplie(!deplie)}
          className="ml-1 font-medium text-texte-doux hover:text-violet-texte hover:underline"
          aria-expanded={deplie}
        >
          {deplie ? "voir moins" : "voir plus"}
        </button>
      )}
    </div>
  );
}

/** « Partager » : copie le lien public du projet dans le presse-papiers. */
export function BoutonPartager({ chemin }: { chemin: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium text-texte-doux hover:bg-fond"
      onClick={async () => {
        const url = `${window.location.origin}${chemin}`;
        try {
          await navigator.clipboard.writeText(url);
          setCopie(true);
          setTimeout(() => setCopie(false), 2000);
        } catch {
          window.prompt("Copie ce lien :", url);
        }
      }}
    >
      {copie ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{copie ? "Lien copié" : "Partager"}</span>
    </button>
  );
}
