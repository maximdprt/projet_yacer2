"use client";
import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { Commune } from "@/lib/types";
import { cn } from "@/lib/utils";

type ReponseGeo = {
  nom: string;
  code: string;
  codesPostaux: string[];
  centre?: { coordinates: [number, number] };
  departement?: { nom: string; code: string };
  region?: { nom: string };
};

/**
 * Autocomplétion d'une commune française avec l'API publique et gratuite geo.api.gouv.fr
 * (sans clé). Enregistre le code INSEE, le code postal, le département, la région et les
 * coordonnées du centre de la commune (jamais l'adresse exacte).
 */
export function ChampCommune({
  valeur,
  onChange,
  placeholder = "Ville",
  className,
}: {
  valeur: Commune | null;
  onChange: (c: Commune | null) => void;
  placeholder?: string;
  className?: string;
}) {
  const [texte, setTexte] = useState(valeur ? `${valeur.commune_nom} (${valeur.code_postal.slice(0, 2)})` : "");
  const [trouvees, setResultats] = useState<Commune[]>([]);
  // Texte trop court, ou commune déjà choisie : aucune proposition (calculé, sans effet).
  const aChercher = texte.trim().length >= 2 && !(valeur && texte.startsWith(valeur.commune_nom));
  const resultats = aChercher ? trouvees : [];
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(0);
  const idListe = useId();
  const delai = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (delai.current) clearTimeout(delai.current);
    const recherche = texte.trim();
    if (recherche.length < 2 || (valeur && texte.startsWith(valeur.commune_nom))) return;
    delai.current = setTimeout(async () => {
      try {
        const parametre = /^\d{5}$/.test(recherche) ? `codePostal=${recherche}` : `nom=${encodeURIComponent(recherche)}`;
        const r = await fetch(`https://geo.api.gouv.fr/communes?${parametre}&fields=nom,code,codesPostaux,centre,departement,region&boost=population&limit=6`);
        const liste = (await r.json()) as ReponseGeo[];
        setResultats(
          liste
            .filter((c) => c.centre && c.departement && c.region)
            .map((c) => ({
              commune_insee: c.code,
              commune_nom: c.nom,
              code_postal: c.codesPostaux[0] ?? "",
              departement: c.departement!.nom,
              region: c.region!.nom,
              lat: c.centre!.coordinates[1],
              lng: c.centre!.coordinates[0],
            })),
        );
        setOuvert(true);
        setActif(0);
      } catch {
        setResultats([]);
      }
    }, 250);
  }, [texte, valeur]);

  function choisir(c: Commune) {
    onChange(c);
    setTexte(`${c.commune_nom} (${c.code_postal.slice(0, 2)})`);
    setOuvert(false);
  }

  return (
    <div className={cn("relative", className)}>
      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gris-400" aria-hidden />
      <input
        role="combobox"
        aria-expanded={ouvert && resultats.length > 0}
        aria-controls={idListe}
        aria-autocomplete="list"
        aria-label={placeholder}
        value={texte}
        placeholder={placeholder}
        onChange={(e) => {
          setTexte(e.target.value);
          if (valeur) onChange(null);
        }}
        onFocus={() => resultats.length && setOuvert(true)}
        onBlur={() => setTimeout(() => setOuvert(false), 150)}
        onKeyDown={(e) => {
          if (!ouvert || !resultats.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActif((i) => (i + 1) % resultats.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActif((i) => (i - 1 + resultats.length) % resultats.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            choisir(resultats[actif]);
          } else if (e.key === "Escape") setOuvert(false);
        }}
        className="h-11 w-full rounded-xl border border-input bg-white pl-10 pr-3 text-[14px] outline-none focus:border-noir"
      />
      {ouvert && resultats.length > 0 && (
        <ul id={idListe} role="listbox" className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-white shadow-lg">
          {resultats.map((c, i) => (
            <li
              key={c.commune_insee}
              role="option"
              aria-selected={i === actif}
              onPointerDown={(e) => {
                e.preventDefault();
                choisir(c);
              }}
              className={cn("flex min-h-11 cursor-pointer items-center justify-between px-3.5 text-[14px]", i === actif && "bg-gris-100")}
            >
              <span>{c.commune_nom}</span>
              <span className="text-[12px] text-gris-500">
                {c.code_postal} · {c.departement}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
