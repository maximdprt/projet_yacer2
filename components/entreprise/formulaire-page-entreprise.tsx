"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { modifierPageEntreprise } from "@/lib/actions/entreprise";
import type { Entreprise } from "@/lib/types";
import { cn } from "@/lib/utils";

const champ = "h-11 w-full rounded-xl border border-input bg-white px-3.5 text-[14px] outline-none focus:border-noir";
const libelle = "mb-1.5 block text-[13px] font-medium text-noir";

/** Modifier la page publique de l'entreprise : nom, logo (lien https), description, site, secteurs, villes. */
export function FormulairePageEntreprise({ entreprise, secteurs }: { entreprise: Entreprise; secteurs: { code: string; nom: string }[] }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [nom, setNom] = useState(entreprise.nom);
  const [logo, setLogo] = useState(entreprise.logo_url ?? "");
  const [description, setDescription] = useState(entreprise.description ?? "");
  const [site, setSite] = useState(entreprise.site ?? "");
  const [choisis, setChoisis] = useState<string[]>(entreprise.secteurs);
  const [villes, setVilles] = useState(entreprise.villes.join(", "));

  function envoyer(e: React.FormEvent) {
    e.preventDefault();
    demarrer(async () => {
      const r = await modifierPageEntreprise({
        nom,
        logo_url: logo,
        description,
        site,
        secteurs: choisis,
        villes: villes
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      });
      if (!r.ok) return void toast.error(r.erreur);
      toast.success(r.message);
      router.refresh();
    });
  }

  return (
    <form onSubmit={envoyer} className="max-w-[720px] space-y-5 rounded-2xl border border-border bg-white p-5 md:p-6">
      <div>
        <label htmlFor="nom" className={libelle}>
          Nom
        </label>
        <input id="nom" required minLength={2} maxLength={120} value={nom} onChange={(e) => setNom(e.target.value)} className={champ} />
      </div>
      <div>
        <label htmlFor="logo" className={libelle}>
          Logo <span className="font-normal text-gris-500">(lien https vers une image ; vide = initiales)</span>
        </label>
        <input id="logo" type="url" value={logo} onChange={(e) => setLogo(e.target.value)} className={champ} placeholder="https://…/logo.png" />
      </div>
      <div>
        <label htmlFor="description" className={libelle}>
          Description
        </label>
        <textarea
          id="description"
          rows={5}
          maxLength={3000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-input bg-white px-3.5 py-3 text-[14px] leading-relaxed outline-none focus:border-noir"
        />
      </div>
      <div>
        <label htmlFor="site" className={libelle}>
          Site
        </label>
        <input id="site" type="url" value={site} onChange={(e) => setSite(e.target.value)} className={champ} placeholder="https://www.exemple.fr" />
      </div>
      <fieldset>
        <legend className={libelle}>Secteurs</legend>
        <div className="flex flex-wrap gap-2">
          {secteurs.map((s) => {
            const actif = choisis.includes(s.code);
            return (
              <label
                key={s.code}
                className={cn(
                  "flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-noir",
                  actif ? "border-noir bg-noir text-white" : "border-border bg-white",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={actif}
                  onChange={() => setChoisis((c) => (actif ? c.filter((x) => x !== s.code) : [...c, s.code]))}
                />
                {actif && <Check className="size-3.5" aria-hidden />}
                {s.nom}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div>
        <label htmlFor="villes" className={libelle}>
          Villes <span className="font-normal text-gris-500">(séparées par des virgules)</span>
        </label>
        <input id="villes" value={villes} onChange={(e) => setVilles(e.target.value)} className={champ} placeholder="Lyon, Montpellier" />
      </div>
      <div className="flex justify-end border-t border-border pt-4">
        <button type="submit" disabled={enCours} className="h-11 rounded-full bg-noir px-6 text-[14px] font-semibold text-white hover:bg-noir/85 disabled:opacity-50">
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
