import * as React from "react";
import { cn } from "@/lib/utils";

// Carte blanche, coins de 16 px, bordure fine (mise en page LinkedIn).
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[16px] border border-bordure bg-carte", className)} {...props} />;
}

export function CardTitre({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-base font-medium text-texte", className)} {...props} />;
}
