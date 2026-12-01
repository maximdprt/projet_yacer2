import { cn } from "@/lib/utils";

// Couleurs des tags de stack : chaque techno garde toujours la même couleur
// (calculée à partir de son nom), pour un rendu « tech » et lisible (contraste AA).
const PALETTE = [
  "bg-violet-clair text-violet-texte",
  "bg-corail-clair text-corail-texte",
  "bg-vert-clair text-vert-texte",
  "bg-ambre-clair text-ambre-texte",
  "bg-rose-clair text-rose-texte",
];

/** Indice de couleur stable pour un nom de techno. */
export function couleurTag(nom: string) {
  let somme = 0;
  for (const c of nom.toLowerCase()) somme = (somme * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[somme % PALETTE.length];
}

/** Tags de stack en police monospace, en pilules. */
export function TagsStack({ stack, className }: { stack: string[]; className?: string }) {
  if (stack.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Stack">
      {stack.map((t) => (
        <li key={t} className={cn("rounded-full px-2.5 py-0.5 font-mono text-xs", couleurTag(t))}>
          {t}
        </li>
      ))}
    </ul>
  );
}
