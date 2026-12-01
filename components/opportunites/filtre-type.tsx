"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { BoutonFiltre } from "@/components/filtres/filtres-lieu-secteur";
import { PanneauBas } from "@/components/panneau-bas";
import { cn } from "@/lib/utils";

const TYPES = [
  { valeur: "", libelle: "Tous les contrats" },
  { valeur: "alternance", libelle: "Alternance" },
  { valeur: "stage", libelle: "Stage" },
  { valeur: "cdi", libelle: "CDI" },
];

/** Filtre centré « Tous les contrats ▾ » : alternance, stage ou CDI (?type=…). */
export function FiltreType() {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const actuel = params.get("type") ?? "";
  const [ouvert, setOuvert] = useState(false);

  function choisir(valeur: string) {
    const p = new URLSearchParams(params.toString());
    if (valeur) p.set("type", valeur);
    else p.delete("type");
    router.push(`${chemin}?${p.toString()}`, { scroll: false });
    setOuvert(false);
  }

  return (
    <>
      <BoutonFiltre libelle={TYPES.find((t) => t.valeur === actuel)?.libelle ?? "Tous les contrats"} actif={!!actuel} onClick={() => setOuvert(true)} />
      <PanneauBas ouvert={ouvert} onOuvertChange={setOuvert} titre="Type de contrat">
        <ul role="radiogroup" aria-label="Type de contrat" className="divide-y divide-border">
          {TYPES.map((t) => (
            <li key={t.valeur}>
              <button
                type="button"
                role="radio"
                aria-checked={actuel === t.valeur}
                onClick={() => choisir(t.valeur)}
                className="flex min-h-12 w-full items-center justify-between text-left text-[15px]"
              >
                {t.libelle}
                <span className={cn("flex size-6 items-center justify-center rounded-full border", actuel === t.valeur ? "border-noir bg-noir text-white" : "border-gris-200")}>
                  {actuel === t.valeur && <Check className="size-4" strokeWidth={3} aria-hidden />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PanneauBas>
    </>
  );
}
