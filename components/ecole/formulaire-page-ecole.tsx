"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { modifierPageEcole } from "@/lib/actions/ecole";
import type { Ecole } from "@/lib/types";

/** Formulaire de la page publique de l'école : nom, ville, logo (lien https), description, formations. */
export function FormulairePageEcole({ ecole }: { ecole: Ecole }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [valeurs, setValeurs] = useState({
    nom: ecole.nom,
    ville: ecole.ville ?? "",
    // Le logo de démo est une image intégrée (data:) : on ne l'affiche pas dans le champ.
    logo_url: ecole.logo_url?.startsWith("https://") ? ecole.logo_url : "",
    description: ecole.description ?? "",
    formations: ecole.formations.join("\n"),
  });
  const changer = (cle: keyof typeof valeurs) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValeurs((v) => ({ ...v, [cle]: e.target.value }));

  function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    demarrer(async () => {
      const r = await modifierPageEcole(valeurs);
      if (!r.ok) {
        toast.error(r.erreur);
        return;
      }
      toast.success(r.message ?? "Enregistré.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={enregistrer} className="space-y-5">
      <Champ id="ecole-nom" libelle="Nom de l'école">
        <Input id="ecole-nom" value={valeurs.nom} onChange={changer("nom")} required minLength={2} maxLength={120} />
      </Champ>
      <Champ id="ecole-ville" libelle="Ville ou campus" aide="Par exemple : Paris · Lyon">
        <Input id="ecole-ville" value={valeurs.ville} onChange={changer("ville")} maxLength={120} />
      </Champ>
      <Champ id="ecole-logo" libelle="Logo (lien https)" aide="Laissez vide pour garder le logo actuel.">
        <Input id="ecole-logo" type="url" inputMode="url" placeholder="https://…" value={valeurs.logo_url} onChange={changer("logo_url")} maxLength={500} />
      </Champ>
      <Champ id="ecole-description" libelle="Description" aide={`${valeurs.description.length} / 2 000 caractères`}>
        <Textarea id="ecole-description" value={valeurs.description} onChange={changer("description")} maxLength={2000} rows={5} />
      </Champ>
      <Champ id="ecole-formations" libelle="Formations" aide="Une formation par ligne (20 maximum). Elles servent de filtre dans le tableau de bord.">
        <Textarea id="ecole-formations" value={valeurs.formations} onChange={changer("formations")} rows={5} />
      </Champ>
      <Button type="submit" disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

function Champ({ id, libelle, aide, children }: { id: string; libelle: string; aide?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-[13.5px] font-medium">
        {libelle}
      </label>
      {children}
      {aide && <p className="text-[12.5px] text-gris-500">{aide}</p>}
    </div>
  );
}
