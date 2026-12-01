"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChampCommune } from "@/components/champ-commune";
import { enregistrerOffre } from "@/lib/actions/entreprise";
import type { Commune, Contrat, ModeTravail, Offre } from "@/lib/types";
import { cn } from "@/lib/utils";

const champ = "h-11 w-full rounded-xl border border-input bg-white px-3.5 text-[14px] outline-none focus:border-noir";
const libelle = "mb-1.5 block text-[13px] font-medium text-noir";

/** Formulaire d'une offre : création (/entreprise/offres/nouvelle) ou modification (/entreprise/offres/[id]). */
export function FormulaireOffre({ offre, secteurs }: { offre?: Offre; secteurs: { code: string; nom: string }[] }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [titre, setTitre] = useState(offre?.titre ?? "");
  const [type, setType] = useState<Contrat>(offre?.type ?? "alternance");
  const [secteur, setSecteur] = useState(offre?.secteur ?? "");
  const [mode, setMode] = useState<ModeTravail>(offre?.mode ?? "site");
  const [commune, setCommune] = useState<Commune | null>(
    offre?.commune_insee && offre.lat !== null && offre.lng !== null
      ? {
          commune_insee: offre.commune_insee,
          commune_nom: offre.commune_nom ?? "",
          code_postal: offre.code_postal ?? "",
          departement: offre.departement ?? "",
          region: offre.region ?? "",
          lat: offre.lat,
          lng: offre.lng,
        }
      : null,
  );
  const [duree, setDuree] = useState(offre?.duree_mois ? String(offre.duree_mois) : type === "cdi" ? "" : "24");
  const [debut, setDebut] = useState(offre?.debut ?? "");
  const [niveau, setNiveau] = useState(offre?.niveau ?? "");
  const [description, setDescription] = useState(offre?.description ?? "");
  const [technologies, setTechnologies] = useState((offre?.technologies ?? []).join(", "));

  function envoyer(e: React.FormEvent) {
    e.preventDefault();
    demarrer(async () => {
      const r = await enregistrerOffre({
        id: offre?.id,
        titre,
        type,
        secteur: secteur || null,
        commune_insee: commune?.commune_insee ?? null,
        commune_nom: commune?.commune_nom ?? null,
        code_postal: commune?.code_postal ?? null,
        departement: commune?.departement ?? null,
        region: commune?.region ?? null,
        lat: commune?.lat ?? null,
        lng: commune?.lng ?? null,
        mode,
        duree_mois: duree ? Number(duree) : null,
        debut: debut || null,
        niveau: niveau || null,
        description: description || null,
        technologies: technologies
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      if (!r.ok) return void toast.error(r.erreur);
      toast.success(r.message);
      router.push("/entreprise");
      router.refresh();
    });
  }

  return (
    <form onSubmit={envoyer} className="max-w-[720px] space-y-5 rounded-2xl border border-border bg-white p-5 md:p-6">
      <div>
        <label htmlFor="titre" className={libelle}>
          Titre de l&apos;offre
        </label>
        <input id="titre" required minLength={3} maxLength={120} value={titre} onChange={(e) => setTitre(e.target.value)} className={champ} placeholder="Alternance — Développeur·se web" />
      </div>

      <fieldset>
        <legend className={libelle}>Type de contrat</legend>
        <div className="flex flex-wrap gap-2">
          {(["alternance", "stage", "cdi"] as const).map((t) => (
            <label
              key={t}
              className={cn(
                "flex h-10 cursor-pointer items-center rounded-full border px-4 text-[14px] font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-noir",
                type === t ? "border-noir bg-noir text-white" : "border-border bg-white",
              )}
            >
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
              {t === "alternance" ? "Alternance" : t === "stage" ? "Stage" : "CDI"}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="secteur" className={libelle}>
            Secteur
          </label>
          <select id="secteur" value={secteur} onChange={(e) => setSecteur(e.target.value)} className={champ}>
            <option value="">Aucun</option>
            {secteurs.map((s) => (
              <option key={s.code} value={s.code}>
                {s.nom}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="mode" className={libelle}>
            Mode
          </label>
          <select id="mode" value={mode} onChange={(e) => setMode(e.target.value as ModeTravail)} className={champ}>
            <option value="site">Sur site</option>
            <option value="hybride">Hybride</option>
            <option value="teletravail">Télétravail</option>
          </select>
        </div>
      </div>

      <div>
        <span className={libelle}>Commune {mode === "teletravail" && <span className="font-normal text-gris-500">(facultative en télétravail)</span>}</span>
        <ChampCommune valeur={commune} onChange={setCommune} placeholder="Commune du poste" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="duree" className={libelle}>
            Durée (mois)
          </label>
          <input id="duree" type="number" min={1} max={60} value={duree} onChange={(e) => setDuree(e.target.value)} className={champ} placeholder={type === "cdi" ? "—" : "24"} />
        </div>
        <div>
          <label htmlFor="debut" className={libelle}>
            Début
          </label>
          <input id="debut" type="date" value={debut} onChange={(e) => setDebut(e.target.value)} className={champ} />
        </div>
        <div>
          <label htmlFor="niveau" className={libelle}>
            Niveau
          </label>
          <input id="niveau" maxLength={60} value={niveau} onChange={(e) => setNiveau(e.target.value)} className={champ} placeholder="Bac+3" />
        </div>
      </div>

      <div>
        <label htmlFor="description" className={libelle}>
          Description
        </label>
        <textarea
          id="description"
          maxLength={5000}
          rows={7}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-input bg-white px-3.5 py-3 text-[14px] leading-relaxed outline-none focus:border-noir"
          placeholder="Missions, équipe, ce que la personne va apprendre…"
        />
        <p className="mt-1 text-right text-[12px] text-gris-400">{description.length} / 5 000</p>
      </div>

      <div>
        <label htmlFor="technologies" className={libelle}>
          Technologies <span className="font-normal text-gris-500">(séparées par des virgules, 15 maximum)</span>
        </label>
        <input id="technologies" value={technologies} onChange={(e) => setTechnologies(e.target.value)} className={champ} placeholder="React, TypeScript, PostgreSQL" />
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <button type="button" onClick={() => router.back()} className="h-11 rounded-full border border-border px-5 text-[14px] font-medium hover:border-noir">
          Annuler
        </button>
        <button type="submit" disabled={enCours} className="h-11 rounded-full bg-noir px-6 text-[14px] font-semibold text-white hover:bg-noir/85 disabled:opacity-50">
          {enCours ? "Enregistrement…" : offre ? "Enregistrer" : "Publier l'offre"}
        </button>
      </div>
    </form>
  );
}
