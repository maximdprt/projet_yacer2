import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Tags et badges en pilules.
const styleBadge = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", {
  variants: {
    couleur: {
      violet: "bg-violet-clair text-violet-texte",
      corail: "bg-corail-clair text-corail-texte",
      vert: "bg-vert-clair text-vert-texte",
      ambre: "bg-ambre-clair text-ambre-texte",
      rose: "bg-rose-clair text-rose-texte",
      gris: "bg-fond text-texte-doux border border-bordure",
    },
  },
  defaultVariants: { couleur: "gris" },
});

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof styleBadge>;

export function Badge({ className, couleur, ...props }: BadgeProps) {
  return <span className={cn(styleBadge({ couleur }), className)} {...props} />;
}
