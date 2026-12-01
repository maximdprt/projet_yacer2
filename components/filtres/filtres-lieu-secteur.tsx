"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { PanneauBas } from "@/components/panneau-bas";
import { ChampCommune } from "@/components/champ-commune";
import { Button } from "@/components/ui/button";
import type { Commune } from "@/lib/types";
import { cn } from "@/lib/utils";

export const RAYONS = [10, 30, 50, 100] as const;

/** Bouton de filtre centré « Tous les secteurs ▾ ». */
export function BoutonFiltre({ libelle, actif, onClick }: { libelle: string; actif?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-9 max-w-[48vw] items-center gap-1 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
        actif ? "border-noir bg-white text-noir" : "border-border bg-white text-gris-600 hover:text-noir",
      )}
    >
      <span className="truncate">{libelle}</span>
      <ChevronDown className="size-4 shrink-0" aria-hidden />
    </button>
  );
}

/**
 * Filtres centrés sous les onglets (section 5.2) : « Tous les secteurs ▾ » et « Toute la France ▾ ».
 * Chacun ouvre un panneau qui monte du bas. Les choix vont dans l'adresse (?secteurs=…&ville=…&rayon=…).
 */
export function FiltresLieuSecteur({ secteurs, multiple = true, enfants }: { secteurs: { code: string; nom: string }[]; multiple?: boolean; enfants?: React.ReactNode }) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const choisis = (params.get("secteurs") ?? "").split(",").filter(Boolean);
  const ville = params.get("ville");
  const rayon = params.get("rayon");

  const [panneau, setPanneau] = useState<"secteurs" | "lieu" | null>(null);
  const [brouillon, setBrouillon] = useState<string[]>(choisis);
  const [commune, setCommune] = useState<Commune | null>(
    ville && params.get("lat")
      ? { commune_nom: ville, commune_insee: "", code_postal: params.get("cp") ?? "", departement: "", region: "", lat: Number(params.get("lat")), lng: Number(params.get("lng")) }
      : null,
  );
  const [rayonChoisi, setRayonChoisi] = useState<number | null>(rayon ? Number(rayon) : 30);

  function appliquer(modifs: Record<string, string | null>) {
    const p = new URLSearchParams(params.toString());
    for (const [cle, valeur] of Object.entries(modifs)) {
      if (valeur === null || valeur === "") p.delete(cle);
      else p.set(cle, valeur);
    }
    router.push(`${chemin}?${p.toString()}`, { scroll: false });
    setPanneau(null);
  }

  const libelleSecteurs =
    choisis.length === 0 ? "Tous les secteurs" : choisis.length === 1 ? (secteurs.find((s) => s.code === choisis[0])?.nom ?? "1 secteur") : `${choisis.length} secteurs`;
  const libelleLieu = ville && rayon ? `${ville} · ${rayon} km` : "Toute la France";

  return (
    <>
      <div className="flex flex-wrap justify-center gap-2">
        <BoutonFiltre libelle={libelleSecteurs} actif={choisis.length > 0} onClick={() => (setBrouillon(choisis), setPanneau("secteurs"))} />
        <BoutonFiltre libelle={libelleLieu} actif={!!ville} onClick={() => setPanneau("lieu")} />
        {enfants}
      </div>

      <PanneauBas
        ouvert={panneau === "secteurs"}
        onOuvertChange={(o) => !o && setPanneau(null)}
        titre="Secteurs"
        pied={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => appliquer({ secteurs: null })}>
              Tous
            </Button>
            <Button className="flex-1" onClick={() => appliquer({ secteurs: brouillon.join(",") || null })}>
              Appliquer
            </Button>
          </div>
        }
      >
        <ul className="divide-y divide-border">
          {secteurs.map((s) => {
            const coche = brouillon.includes(s.code);
            return (
              <li key={s.code}>
                <button
                  type="button"
                  role={multiple ? "checkbox" : "radio"}
                  aria-checked={coche}
                  onClick={() =>
                    setBrouillon((b) => (multiple ? (coche ? b.filter((x) => x !== s.code) : [...b, s.code]) : coche ? [] : [s.code]))
                  }
                  className="flex min-h-12 w-full items-center justify-between text-left text-[15px]"
                >
                  {s.nom}
                  <span className={cn("flex size-6 items-center justify-center rounded-md border", coche ? "border-noir bg-noir text-white" : "border-gris-200")}>
                    {coche && <Check className="size-4" strokeWidth={3} aria-hidden />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PanneauBas>

      <PanneauBas
        ouvert={panneau === "lieu"}
        onOuvertChange={(o) => !o && setPanneau(null)}
        titre="Ville et rayon"
        pied={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => appliquer({ ville: null, lat: null, lng: null, rayon: null, cp: null })}>
              Toute la France
            </Button>
            <Button
              className="flex-1"
              disabled={!commune || !rayonChoisi}
              onClick={() =>
                commune &&
                appliquer({ ville: commune.commune_nom, lat: String(commune.lat), lng: String(commune.lng), cp: commune.code_postal, rayon: String(rayonChoisi) })
              }
            >
              Appliquer
            </Button>
          </div>
        }
      >
        <ChampCommune valeur={commune} onChange={setCommune} placeholder="Une ville ou un code postal" />
        <p className="mb-2 mt-5 text-[13px] font-medium text-gris-600">Rayon</p>
        <div className="grid grid-cols-4 gap-2">
          {RAYONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rayonChoisi === r}
              onClick={() => setRayonChoisi(r)}
              className={cn("min-h-11 rounded-full border text-[14px] font-medium", rayonChoisi === r ? "border-noir bg-noir text-white" : "border-border")}
            >
              {r} km
            </button>
          ))}
        </div>
      </PanneauBas>
    </>
  );
}
