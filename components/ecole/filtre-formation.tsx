"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";

/** Filtre « Toutes les formations ▾ » : la formation choisie va dans l'adresse (?formation=…). */
export function FiltreFormation({ formations, choisie }: { formations: string[]; choisie: string | null }) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  if (!formations.length) return null;

  function changer(valeur: string) {
    const p = new URLSearchParams(params.toString());
    if (valeur) p.set("formation", valeur);
    else p.delete("formation");
    const s = p.toString();
    router.push(`${chemin}${s ? `?${s}` : ""}`, { scroll: false });
  }

  return (
    <label className="relative inline-flex">
      <span className="sr-only">Formation</span>
      <select
        value={choisie ?? ""}
        onChange={(e) => changer(e.target.value)}
        className="h-10 appearance-none rounded-full border border-border bg-white pl-4 pr-9 text-[13.5px] font-medium text-noir outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="">Toutes les formations</option>
        {formations.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-gris-500" aria-hidden />
    </label>
  );
}
