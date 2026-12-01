"use client";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * Panneau qui monte du bas de l'écran (filtres, commentaires, postuler…).
 * Sur ordinateur, il reste centré et limité en largeur.
 */
export function PanneauBas({
  ouvert,
  onOuvertChange,
  titre,
  description,
  children,
  hauteur = "auto",
  sombre = false,
  pied,
}: {
  ouvert: boolean;
  onOuvertChange: (o: boolean) => void;
  titre: string;
  description?: string;
  children: React.ReactNode;
  hauteur?: "auto" | "70";
  sombre?: boolean;
  pied?: React.ReactNode;
}) {
  return (
    <Sheet open={ouvert} onOpenChange={onOuvertChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn(
          "mx-auto flex max-h-[88dvh] w-full max-w-[560px] flex-col gap-0 rounded-t-2xl border-0 p-0 shadow-xl",
          hauteur === "70" && "h-[70dvh]",
          sombre && "bg-white",
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-gris-200" aria-hidden />
        <div className="shrink-0 px-5 pb-3 pt-3">
          <SheetTitle className="text-center text-[16px] font-semibold text-noir">{titre}</SheetTitle>
          {description && <SheetDescription className="mt-1 text-center text-[13px] text-gris-500">{description}</SheetDescription>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {pied && <div className="shrink-0 border-t border-border px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">{pied}</div>}
      </SheetContent>
    </Sheet>
  );
}
