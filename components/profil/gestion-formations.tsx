"use client";
import { useActionState, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { enregistrerFormation, supprimerFormation } from "@/lib/actions/profil";
import { Button } from "@/components/ui/button";
import { Input, Label, MessageFormulaire } from "@/components/ui/champs";
import type { Formation } from "@/lib/types";

/** Liste des formations avec ajout, modification et suppression. */
export function GestionFormations({ formations }: { formations: Formation[] }) {
  const [enEdition, setEnEdition] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-bordure">
        {formations.map((f) =>
          enEdition === f.id ? (
            <li key={f.id} className="py-3">
              <FormulaireFormation formation={f} onTermine={() => setEnEdition(null)} />
            </li>
          ) : (
            <li key={f.id} className="flex items-start justify-between gap-2 py-3">
              <div>
                <p className="font-medium">{f.ecole_nom}</p>
                <p className="text-sm text-texte-doux">
                  {[f.diplome, [f.debut?.slice(0, 4), f.fin?.slice(0, 4)].filter(Boolean).join(" – ")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex gap-1">
                <Button variante="fantome" taille="icone" onClick={() => setEnEdition(f.id)} aria-label={`Modifier ${f.ecole_nom}`}>
                  <Pencil className="h-4 w-4" aria-hidden />
                </Button>
                <form action={supprimerFormation.bind(null, f.id)}>
                  <Button type="submit" variante="fantome" taille="icone" aria-label={`Supprimer ${f.ecole_nom}`}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </form>
              </div>
            </li>
          ),
        )}
      </ul>
      <details className="rounded-[16px] border border-bordure p-3">
        <summary className="cursor-pointer text-sm font-medium text-violet-texte">Ajouter une formation</summary>
        <div className="mt-3">
          <FormulaireFormation />
        </div>
      </details>
    </div>
  );
}

function FormulaireFormation({ formation, onTermine }: { formation?: Formation; onTermine?: () => void }) {
  const [etat, action, enCours] = useActionState(
    async (precedent: Awaited<ReturnType<typeof enregistrerFormation>> | null, fd: FormData) => {
      const r = await enregistrerFormation(precedent, fd);
      if (r.ok) onTermine?.();
      return r;
    },
    null,
  );
  const prefixe = formation?.id ?? "nouvelle-formation";

  return (
    <form action={action} className="space-y-3">
      {formation && <input type="hidden" name="id" value={formation.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${prefixe}-ecole`}>École</Label>
          <Input id={`${prefixe}-ecole`} name="ecole_nom" defaultValue={formation?.ecole_nom} maxLength={120} required />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-diplome`}>Diplôme</Label>
          <Input id={`${prefixe}-diplome`} name="diplome" defaultValue={formation?.diplome ?? ""} maxLength={120} placeholder="Bachelor développement web" />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-debut`}>Début</Label>
          <Input id={`${prefixe}-debut`} name="debut" type="date" defaultValue={formation?.debut ?? ""} />
        </div>
        <div>
          <Label htmlFor={`${prefixe}-fin`}>Fin (vide si en cours)</Label>
          <Input id={`${prefixe}-fin`} name="fin" type="date" defaultValue={formation?.fin ?? ""} />
        </div>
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
