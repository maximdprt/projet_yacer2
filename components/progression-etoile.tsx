import { Star } from "lucide-react";
import { OBJECTIF_ETOILE } from "@/lib/config";
import { cn } from "@/lib/utils";

/** Barre verte de progression vers l'étoile Sezam (1 000 recommandations). */
export function ProgressionEtoile({ nbRecos, etoile, compact = false }: { nbRecos: number; etoile: boolean; compact?: boolean }) {
  const pourcentage = Math.min(100, (nbRecos / OBJECTIF_ETOILE) * 100);
  return (
    <div>
      <div
        className="h-2 overflow-hidden rounded-full bg-gris-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={OBJECTIF_ETOILE}
        aria-valuenow={Math.min(nbRecos, OBJECTIF_ETOILE)}
        aria-label="Progression vers l'étoile Sezam"
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pourcentage}%` }} />
      </div>
      <p className={cn("mt-1.5 flex items-center gap-1 text-gris-500", compact ? "text-[11.5px]" : "text-[12.5px]")}>
        <Star className={cn("size-3.5", etoile ? "fill-accent text-accent-fonce" : "text-gris-400")} aria-hidden />
        {etoile
          ? "Étoile Sezam obtenue"
          : `Étoile Sezam à ${OBJECTIF_ETOILE.toLocaleString("fr-FR")} recommandations · encore ${(OBJECTIF_ETOILE - nbRecos).toLocaleString("fr-FR")}`}
      </p>
    </div>
  );
}
