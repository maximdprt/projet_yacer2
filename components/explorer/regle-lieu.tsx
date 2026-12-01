"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { PanneauBas } from "@/components/panneau-bas";
import { ChampCommune } from "@/components/champ-commune";
import { RAYONS } from "@/components/filtres/filtres-lieu-secteur";
import { Button } from "@/components/ui/button";
import type { Commune } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Bouton « Régler » de « Talents près de toi » : choisir une ville et un rayon (?ville=&lat=&lng=&rayon=). */
export function RegleLieu({ libelle }: { libelle: string }) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const [ouvert, setOuvert] = useState(false);
  const [commune, setCommune] = useState<Commune | null>(null);
  const [rayon, setRayon] = useState<number>(Number(params.get("rayon")) || 50);

  function appliquer(c: Commune | null) {
    const p = new URLSearchParams(params.toString());
    for (const cle of ["ville", "lat", "lng", "rayon"]) p.delete(cle);
    if (c) {
      p.set("ville", c.commune_nom);
      p.set("lat", String(c.lat));
      p.set("lng", String(c.lng));
      p.set("rayon", String(rayon));
    }
    router.push(`${chemin}${p.toString() ? `?${p}` : ""}`, { scroll: false });
    setOuvert(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="inline-flex h-9 max-w-[60vw] items-center gap-1.5 rounded-full border border-border bg-white px-3.5 text-[13px] font-medium text-noir hover:border-noir"
      >
        <SlidersHorizontal className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{libelle}</span>
      </button>
      <PanneauBas
        ouvert={ouvert}
        onOuvertChange={setOuvert}
        titre="Ville et rayon"
        description="Les talents sont cherchés autour du centre de la commune."
        pied={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => appliquer(null)}>
              Ma ville
            </Button>
            <Button className="flex-1" disabled={!commune} onClick={() => appliquer(commune)}>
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
              aria-pressed={rayon === r}
              onClick={() => setRayon(r)}
              className={cn("min-h-11 rounded-full border text-[14px] font-medium", rayon === r ? "border-noir bg-noir text-white" : "border-border")}
            >
              {r} km
            </button>
          ))}
        </div>
      </PanneauBas>
    </>
  );
}
