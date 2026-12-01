import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Boutons en pilule, graisse 500, sans dégradé. Variantes alignées sur les rôles de couleur.
export const styleBouton = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap",
  {
    variants: {
      variante: {
        principal: "bg-violet text-white hover:bg-violet-texte",
        secondaire: "border border-violet text-violet-texte bg-white hover:bg-violet-clair",
        fantome: "text-texte-doux hover:bg-fond",
        recommandation: "bg-corail-clair text-corail-texte border border-corail/40 hover:border-corail",
        echange: "bg-vert-clair text-vert-texte border border-vert/40 hover:border-vert",
        danger: "border border-rose text-rose-texte bg-white hover:bg-rose-clair",
      },
      taille: {
        sm: "h-8 px-3 text-sm",
        md: "h-9 px-4 text-sm",
        lg: "h-11 px-6 text-base",
        icone: "h-9 w-9",
      },
    },
    defaultVariants: { variante: "principal", taille: "md" },
  },
);

export type BoutonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof styleBouton>;

export function Button({ className, variante, taille, type = "button", ...props }: BoutonProps) {
  return <button type={type} className={cn(styleBouton({ variante, taille }), className)} {...props} />;
}
