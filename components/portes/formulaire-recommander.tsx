"use client";

import { useActionState, useState } from "react";
import { DoorOpen } from "lucide-react";
import { recommander } from "@/lib/actions/portes";
import { Button } from "@/components/ui/button";
import { Aide, CaseACocher, Input, Label, MessageFormulaire, RappelSensible, Textarea } from "@/components/ui/champs";
import type { ResultatAction } from "@/lib/types";

/**
 * Recommander (porte n° 1). Rien n'est envoyé au clic : le junior reçoit une demande,
 * choisit d'afficher la recommandation et, séparément, d'accepter la transmission.
 */
export function FormulaireRecommander({ projetId, entrepriseNom }: { projetId: string; entrepriseNom: string | null }) {
  const [etat, action, enCours] = useActionState<ResultatAction | null, FormData>(recommander, null);
  const [texte, setTexte] = useState("");

  if (etat?.ok) {
    return (
      <p role="status" className="rounded-lg bg-corail-clair p-3 text-sm text-corail-texte">
        {etat.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3 rounded-[12px] border border-corail/40 bg-corail-clair/50 p-4">
      <input type="hidden" name="projet_id" value={projetId} />
      <h3 className="flex items-center gap-2 text-sm font-medium text-corail-texte">
        <DoorOpen className="h-4 w-4" aria-hidden />
        Recommander ce junior
      </h3>
      <div>
        <Label htmlFor="reco-message">Ta recommandation (300 caractères maximum)</Label>
        <Textarea
          id="reco-message"
          name="message"
          required
          maxLength={300}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          className="bg-white"
        />
        <Aide aria-live="polite">{300 - texte.length} caractères restants</Aide>
        <RappelSensible />
      </div>
      <div>
        <Label htmlFor="reco-poste">Poste visé (facultatif)</Label>
        <Input id="reco-poste" name="poste_vise" maxLength={120} placeholder="Ex. : alternance back-end" className="bg-white" />
      </div>
      <CaseACocher
        name="transmission_demandee"
        libelle={`Je souhaite transmettre ce profil à mon entreprise${entrepriseNom ? ` (${entrepriseNom})` : ""}`}
        aide="Le junior verra exactement qui reçoit quoi et pourquoi, et décidera. Tu ne recevras sa fiche qu'après son accord."
      />
      <p className="text-xs text-corail-texte">Rien n&apos;est envoyé sans l&apos;accord du junior.</p>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
      <Button type="submit" variante="recommandation" disabled={enCours}>
        {enCours ? "Envoi…" : "Recommander"}
      </Button>
    </form>
  );
}
