import { Check, KeyRound, Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** ✓ « Élève vérifié » par son école. */
export function Verifie({ className }: { className?: string }) {
  return (
    <span
      title="Élève vérifié par son école"
      className={cn("inline-flex size-[15px] shrink-0 items-center justify-center rounded-full bg-noir text-white", className)}
    >
      <Check className="size-[10px]" strokeWidth={3.5} aria-hidden />
      <span className="sr-only">Élève vérifié</span>
    </span>
  );
}

/** Étoile Sezam : 1 000 recommandations. Affichée partout à côté du nom. */
export function Etoile({ className }: { className?: string }) {
  return (
    <span title="Étoile Sezam : 1 000 recommandations" className={cn("inline-flex shrink-0", className)}>
      <Star className="size-[15px] fill-accent text-accent-fonce" aria-hidden />
      <span className="sr-only">Étoile Sezam</span>
    </span>
  );
}

/** Badge vert RECRUTEUR (texte noir sur vert). */
export function BadgeRecruteur({ className }: { className?: string }) {
  return (
    <span className={cn("rounded-[5px] bg-accent px-1.5 py-[1px] text-[10px] font-semibold tracking-wide text-accent-foreground", className)}>
      RECRUTEUR
    </span>
  );
}

/** Badge « Élève vérifié » en toutes lettres (profil, vue plein écran). */
export function BadgeEleveVerifie({ sombre = false }: { sombre?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium",
        sombre ? "bg-white/15 text-white" : "bg-gris-100 text-noir",
      )}
    >
      <Check className="size-3" strokeWidth={3} aria-hidden /> Élève vérifié
    </span>
  );
}

/** Nom d'un membre suivi de ses badges (✓, ★). */
export function NomAvecBadges({
  prenom,
  nom,
  verifie,
  etoile,
  className,
}: {
  prenom: string;
  nom: string;
  verifie?: boolean;
  etoile?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      <span className="truncate">
        {prenom} {nom}
      </span>
      {verifie && <Verifie />}
      {etoile && <Etoile />}
    </span>
  );
}

/** Clé verte des recommandations. */
export function CleReco({ className }: { className?: string }) {
  return <KeyRound className={cn("size-4 text-accent-fonce", className)} aria-hidden />;
}
