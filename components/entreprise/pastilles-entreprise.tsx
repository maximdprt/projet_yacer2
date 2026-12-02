import { Check } from "lucide-react";
import { LIBELLE_STATUT_RECRUTEUR } from "@/lib/format";
import type { StatutCandidature } from "@/lib/types";
import { cn } from "@/lib/utils";

/** « Pourquoi en tête » : les raisons du classement (règles publiques), avec une coche verte. */
export function Raisons({ raisons, className }: { raisons: string[]; className?: string }) {
  if (!raisons.length) return <span className="text-[12px] text-gris-400">—</span>;
  return (
    <ul className={cn("flex flex-wrap gap-1", className)} aria-label="Pourquoi en tête">
      {raisons.map((r) => (
        <li key={r} className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-white px-2 text-[12px] font-medium">
          <Check className="size-3 text-accent-fonce" strokeWidth={3} aria-hidden />
          {r}
        </li>
      ))}
    </ul>
  );
}

/** Statut d'une candidature côté recruteur : « Nouvelle » a une bordure verte (à traiter). */
export function PastilleStatut({ statut }: { statut: StatutCandidature }) {
  const nouvelle = statut === "envoyee" || statut === "vue";
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold",
        nouvelle && "border-[1.5px] border-accent bg-white text-noir",
        statut === "discussion" && "bg-gris-100 text-noir",
        statut === "entretien" && "bg-noir text-white",
        statut === "retenue" && "bg-noir text-accent",
        statut === "non_retenue" && "border border-border bg-white text-gris-500",
      )}
    >
      {LIBELLE_STATUT_RECRUTEUR[statut]}
    </span>
  );
}

/** Statut d'une offre (ouverte, en pause, clôturée). */
export function PastilleStatutOffre({ statut }: { statut: "ouverte" | "pause" | "close" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold",
        statut === "ouverte" && "bg-noir text-white",
        statut === "pause" && "bg-gris-100 text-noir",
        statut === "close" && "border border-border text-gris-500",
      )}
    >
      {statut === "ouverte" && <span className="size-1.5 rounded-full bg-white" aria-hidden />}
      {statut === "ouverte" ? "Ouverte" : statut === "pause" ? "En pause" : "Clôturée"}
    </span>
  );
}

/** Titre de page de l'espace admin, avec des actions à droite. */
export function TitreEspace({ titre, description, actions }: { titre: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold tracking-[-0.3px]">{titre}</h1>
        {description && <p className="mt-1 text-[14px] text-gris-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
