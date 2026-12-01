"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { ChampCommune } from "@/components/champ-commune";
import type { Commune } from "@/lib/types";

const champ = "h-11 w-full rounded-xl border border-input bg-white px-3 text-[14px] outline-none focus:border-noir";

export type FiltresTalentsValeurs = {
  secteur: string;
  type: string;
  disponibilite: string;
  ville: string | null;
  lat: number | null;
  lng: number | null;
  rayon: number;
};

/** Filtres de « Chercher des talents » : secteur, ville et rayon, type de contrat, disponibilité. Tout va dans l'adresse. */
export function FiltresTalents({ secteurs, valeurs }: { secteurs: { code: string; nom: string }[]; valeurs: FiltresTalentsValeurs }) {
  const router = useRouter();
  const [secteur, setSecteur] = useState(valeurs.secteur);
  const [type, setType] = useState(valeurs.type);
  const [dispo, setDispo] = useState(valeurs.disponibilite);
  const [rayon, setRayon] = useState(String(valeurs.rayon));
  const [commune, setCommune] = useState<Commune | null>(
    valeurs.ville && valeurs.lat !== null && valeurs.lng !== null
      ? { commune_nom: valeurs.ville, commune_insee: "", code_postal: "", departement: "", region: "", lat: valeurs.lat, lng: valeurs.lng }
      : null,
  );

  function chercher(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (secteur) p.set("secteur", secteur);
    if (type) p.set("type", type);
    if (dispo) p.set("dispo", dispo);
    if (commune) {
      p.set("ville", commune.commune_nom);
      p.set("lat", String(commune.lat));
      p.set("lng", String(commune.lng));
      p.set("rayon", rayon);
    }
    router.push(`/entreprise/talents${p.toString() ? `?${p}` : ""}`);
  }

  return (
    <form onSubmit={chercher} className="grid gap-3 rounded-2xl border border-border bg-white p-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.4fr_110px_1fr_auto] xl:items-end">
      <label className="block text-[12px] font-medium text-gris-500">
        Secteur
        <select value={secteur} onChange={(e) => setSecteur(e.target.value)} className={`${champ} mt-1 text-noir`}>
          <option value="">Tous les secteurs</option>
          {secteurs.map((s) => (
            <option key={s.code} value={s.code}>
              {s.nom}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[12px] font-medium text-gris-500">
        Type
        <select value={type} onChange={(e) => setType(e.target.value)} className={`${champ} mt-1 text-noir`}>
          <option value="">Tous les contrats</option>
          <option value="alternance">Alternance</option>
          <option value="stage">Stage</option>
          <option value="cdi">CDI</option>
        </select>
      </label>
      <div className="block text-[12px] font-medium text-gris-500">
        Ville
        <ChampCommune valeur={commune} onChange={setCommune} placeholder="Toute la France" className="mt-1 text-noir" />
      </div>
      <label className="block text-[12px] font-medium text-gris-500">
        Rayon
        <select value={rayon} onChange={(e) => setRayon(e.target.value)} disabled={!commune} className={`${champ} mt-1 text-noir disabled:opacity-50`}>
          {[10, 30, 50, 100].map((r) => (
            <option key={r} value={r}>
              {r} km
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[12px] font-medium text-gris-500">
        Disponible avant le
        <input type="date" value={dispo} onChange={(e) => setDispo(e.target.value)} className={`${champ} mt-1 text-noir`} />
      </label>
      <button type="submit" className="flex h-11 items-center justify-center gap-2 rounded-full bg-noir px-5 text-[14px] font-semibold text-white hover:bg-noir/85">
        <Search className="size-4" aria-hidden /> Chercher
      </button>
    </form>
  );
}
