"use client";
import { useActionState, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { enregistrerExperience, supprimerExperience } from "@/lib/actions/profil";
import { Button } from "@/components/ui/button";
import { Input, Label, MessageFormulaire, RappelSensible, Select, Textarea } from "@/components/ui/champs";
import { TYPES_EXPERIENCE } from "@/lib/constantes";
import { dateCourte } from "@/lib/utils";
import type { Experience } from "@/lib/types";

/** Liste des expériences tech avec ajout, modification et suppression. */
export function GestionExperiences({ experiences }: { experiences: Experience[] }) {
  const [enEdition, setEnEdition] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-bordure">
        {experiences.map((e) =>
          enEdition === e.id ? (
            <li key={e.id} className="py-3">
              <FormulaireExperience experience={e} onTermine={() => setEnEdition(null)} />
            </li>
          ) : (
            <li key={e.id} className="flex items-start justify-between gap-2 py-3">
              <div>
                <p className="font-medium">{e.titre}</p>
                <p className="text-sm text-texte-doux">
                  {e.organisation} · {dateCourte(e.debut)} – {e.fin ? dateCourte(e.fin) : "aujourd'hui"}
                </p>
              </div>
              <div className="flex gap-1">
                <Button variante="fantome" taille="icone" onClick={() => setEnEdition(e.id)} aria-label={`Modifier ${e.titre}`}>
                  <Pencil className="h-4 w-4" aria-hidden />
                </Button>
                <form action={supprimerExperience.bind(null, e.id)}>
                  <Button type="submit" variante="fantome" taille="icone" aria-label={`Supprimer ${e.titre}`}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </form>
              </div>
            </li>
          ),
        )}
      </ul>
      <details className="rounded-[16px] border border-bordure p-3">
        <summary className="cursor-pointer text-sm font-medium text-violet-texte">Ajouter une expérience tech</summary>
        <div className="mt-3">
          <FormulaireExperience />
        </div>
      </details>
    </div>
  );
}

function FormulaireExperience({ experience, onTermine }: { experience?: Experience; onTermine?: () => void }) {
  const [etat, action, enCours] = useActionState(async (precedent: Awaited<ReturnType<typeof enregistrerExperience>> | null, fd: FormData) => {
    const r = await enregistrerExperience(precedent, fd);
    if (r.ok) onTermine?.();
    return r;
  }, null);
  const prefixe = experience?.id ?? "nouvelle";

  return (
    <form action={action} className="space-y-3">
      {experience && <input type="hidden" name="id" value={experience.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${prefixe}-titre`}>Titre</Label>
          <Input id={`${prefixe}-titre`} name="titre" defaultValue={experience?.titre} maxLength={120} required />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-organisation`}>Organisation</Label>
          <Input id={`${prefixe}-organisation`} name="organisation" defaultValue={experience?.organisation} maxLength={120} required />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-type`}>Type</Label>
          <Select id={`${prefixe}-type`} name="type" defaultValue={experience?.type ?? "alternance"}>
            {TYPES_EXPERIENCE.map((t) => (
              <option key={t.valeur} value={t.valeur}>
                {t.libelle}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor={`${prefixe}-stack`}>Stack (virgules)</Label>
          <Input id={`${prefixe}-stack`} name="stack" defaultValue={experience?.stack.join(", ")} />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-debut`}>Début</Label>
          <Input id={`${prefixe}-debut`} name="debut" type="date" defaultValue={experience?.debut} required />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-fin`}>Fin (vide si en cours)</Label>
          <Input id={`${prefixe}-fin`} name="fin" type="date" defaultValue={experience?.fin ?? ""} />
        </div>
      </div>
      <div>
        <Label htmlFor={`${prefixe}-description`}>Description</Label>
        <Textarea id={`${prefixe}-description`} name="description" defaultValue={experience?.description ?? ""} maxLength={1500} />
        <RappelSensible />
      </div>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} succes={etat?.ok ? etat.message : null} />
      <div className="flex justify-end gap-2">
        {onTermine && (
          <Button variante="fantome" onClick={onTermine}>
            Annuler
          </Button>
        )}
        <Button type="submit" taille="sm" disabled={enCours}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
