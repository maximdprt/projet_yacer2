"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { basculerAbonnement } from "@/lib/actions/posts";
import { cn } from "@/lib/utils";

/** « S'abonner » / « Abonné » (mise à jour immédiate, annulée si le serveur refuse). */
export function BoutonSuivre({
  cibleId,
  abonne: initial,
  compact = false,
  sombre = false,
  className,
  onChange,
}: {
  cibleId: string;
  abonne: boolean;
  compact?: boolean;
  sombre?: boolean;
  className?: string;
  onChange?: (abonne: boolean) => void;
}) {
  const [abonne, setAbonne] = useState(initial);
  const [, demarrer] = useTransition();

  function basculer() {
    const suivant = !abonne;
    setAbonne(suivant);
    onChange?.(suivant);
    demarrer(async () => {
      const r = await basculerAbonnement(cibleId, suivant);
      if (!r.ok) {
        setAbonne(!suivant);
        onChange?.(!suivant);
        toast.error(r.erreur);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={basculer}
      aria-pressed={abonne}
      className={cn(
        "shrink-0 rounded-full font-semibold transition-colors",
        compact ? "h-8 px-3 text-[12.5px]" : "h-9 px-4 text-[13px]",
        abonne
          ? sombre
            ? "border border-white/40 text-white"
            : "border border-border bg-white text-gris-600"
          : sombre
            ? "bg-white text-noir"
            : "bg-noir text-white hover:bg-noir/85",
        className,
      )}
    >
      {abonne ? "Abonné" : "S'abonner"}
    </button>
  );
}
