import Link from "next/link";
import { cn } from "@/lib/utils";

export type Onglet = { href: string; libelle: string; actif: boolean; pastille?: boolean | number };

/**
 * Onglets centrés en capsule (section 4) : fond gris clair, onglet actif noir avec texte blanc.
 * Ce sont des liens (l'onglet est dans l'adresse : partage et bouton retour fonctionnent).
 */
export function OngletsCapsule({ onglets, className }: { onglets: Onglet[]; className?: string }) {
  return (
    <nav aria-label="Onglets" className={cn("flex justify-center", className)}>
      <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-gris-100 p-1 sans-barre">
        {onglets.map((o) => (
          <Link
            key={o.href}
            href={o.href}
            scroll={false}
            aria-current={o.actif ? "page" : undefined}
            className={cn(
              "relative flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13.5px] font-medium transition-colors",
              o.actif ? "bg-noir text-white" : "text-gris-600 hover:text-noir",
            )}
          >
            {o.libelle}
            {typeof o.pastille === "number" && o.pastille > 0 ? (
              <span className="min-w-[18px] rounded-full bg-accent px-1 text-center text-[11px] font-semibold leading-[18px] text-accent-foreground">
                {o.pastille}
              </span>
            ) : o.pastille === true ? (
              <span className="size-2 rounded-full bg-accent" aria-label="nouveau" />
            ) : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** Onglets capsule pilotés par un état (sans changer l'adresse). */
export function OngletsCapsuleBoutons<T extends string>({
  onglets,
  actif,
  onChange,
  className,
}: {
  onglets: { valeur: T; libelle: string }[];
  actif: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex justify-center", className)}>
      <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-gris-100 p-1 sans-barre">
        {onglets.map((o) => (
          <button
            key={o.valeur}
            role="tab"
            type="button"
            aria-selected={o.valeur === actif}
            onClick={() => onChange(o.valeur)}
            className={cn(
              "min-h-9 whitespace-nowrap rounded-full px-4 text-[13.5px] font-medium transition-colors",
              o.valeur === actif ? "bg-noir text-white" : "text-gris-600 hover:text-noir",
            )}
          >
            {o.libelle}
          </button>
        ))}
      </div>
    </div>
  );
}
