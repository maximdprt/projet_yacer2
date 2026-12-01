import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

/**
 * Serrure de Sezam (en attendant un vrai logo) : un cadenas noir avec un trou de serrure
 * orange — « Sésame, ouvre-toi ». Les couleurs viennent des jetons de l'app (--noir, --accent).
 */
export function Serrure({ className, taille = 22 }: { className?: string; taille?: number }) {
  return (
    <svg
      viewBox="0 0 24 28"
      width={taille * (24 / 28)}
      height={taille}
      aria-hidden
      className={cn("shrink-0", className)}
    >
      {/* Anse du cadenas */}
      <path d="M6.5 12V8.5a5.5 5.5 0 0 1 11 0V12" fill="none" stroke="var(--noir)" strokeWidth="2.8" strokeLinecap="round" />
      {/* Corps */}
      <rect x="2" y="11" width="20" height="16" rx="4.5" fill="var(--noir)" />
      {/* Trou de serrure orange */}
      <circle cx="12" cy="17.5" r="2.6" fill="var(--accent)" />
      <path d="M10.9 18.5h2.2l.6 4.2h-3.4z" fill="var(--accent)" />
    </svg>
  );
}

/** Le nom « sezam » (Inter 600, lettres rapprochées) précédé de la serrure. */
export function NomSezam({ className, sansSerrure = false }: { className?: string; sansSerrure?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[22px] leading-none text-noir", className)}>
      {!sansSerrure && <Serrure taille={22} className="h-[1em] w-auto" />}
      <span className="nom-sezam">{APP_NAME}</span>
    </span>
  );
}
