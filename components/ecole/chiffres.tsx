import { cn } from "@/lib/utils";
import { LIBELLE_STATUT_ELEVE, type StatutEleve } from "@/lib/ecole";

/** Une carte chiffrée du tableau de bord. « fort » = fond noir avec le chiffre en orange. */
export function CarteChiffre({
  titre,
  valeur,
  detail,
  fort = false,
}: {
  titre: string;
  valeur: React.ReactNode;
  detail?: React.ReactNode;
  fort?: boolean;
}) {
  return (
    <div className={cn("rounded-2xl border p-4", fort ? "border-noir bg-noir text-white" : "border-border bg-white")}>
      <p className={cn("text-[13px]", fort ? "text-white/70" : "text-gris-500")}>{titre}</p>
      <p className={cn("mt-2 text-[30px] font-semibold leading-none tracking-tight", fort && "text-accent")}>{valeur}</p>
      {detail && <p className={cn("mt-2 text-[12.5px]", fort ? "text-white/70" : "text-gris-500")}>{detail}</p>}
    </div>
  );
}

/** Statut d'un élève dans le tableau (sans orange : l'orange est réservé à ce qui est à valider). */
export function StatutEleveBadge({ statut, entreprise }: { statut: StatutEleve; entreprise?: string | null }) {
  const styles: Record<StatutEleve, string> = {
    alternance_validee: "bg-noir text-white",
    alternance_sans_preuve: "border border-noir text-noir",
    entretien: "bg-gris-100 text-noir",
    en_recherche: "border border-border text-gris-600",
    a_accompagner: "border border-dashed border-gris-500 text-noir",
  };
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span className={cn("inline-flex w-fit whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium", styles[statut])}>
        {LIBELLE_STATUT_ELEVE[statut]}
      </span>
      {entreprise && (statut === "alternance_validee" || statut === "alternance_sans_preuve") && (
        <span className="text-[12px] text-gris-500">{entreprise}</span>
      )}
    </span>
  );
}
