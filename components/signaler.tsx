"use client";

import { useActionState, useState } from "react";
import { Flag } from "lucide-react";
import { signaler } from "@/lib/actions/interactions";
import { Button } from "@/components/ui/button";
import { Label, MessageFormulaire, RappelSensible, Textarea } from "@/components/ui/champs";
import { cn } from "@/lib/utils";
import type { ResultatAction } from "@/lib/types";

type CibleType = "projet" | "commentaire" | "profil" | "message" | "conversation";

/**
 * Bouton « Signaler » (DSA, règle 21), présent partout.
 * Ouvre un petit formulaire ; le signalement part automatiquement en alerte vers l'équipe.
 */
export function BoutonSignaler({
  cibleType,
  cibleId,
  className,
}: {
  cibleType: CibleType;
  cibleId: string;
  className?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [etat, action, enCours] = useActionState<ResultatAction | null, FormData>(signaler, null);
  const idChamp = `raison-${cibleType}-${cibleId}`;

  if (etat?.ok) {
    return (
      <p role="status" className={cn("text-xs text-vert-texte", className)}>
        {etat.message}
      </p>
    );
  }

  return (
    <div className={cn("text-sm", className)}>
      {!ouvert ? (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-texte-doux hover:bg-fond hover:text-texte"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden />
          Signaler
        </button>
      ) : (
        <form action={action} className="mt-2 space-y-2 rounded-lg border border-bordure bg-white p-3">
          <input type="hidden" name="cible_type" value={cibleType} />
          <input type="hidden" name="cible_id" value={cibleId} />
          <Label htmlFor={idChamp}>Pourquoi signales-tu ce contenu ?</Label>
          <Textarea id={idChamp} name="raison" required minLength={3} maxLength={1000} className="min-h-16" />
          <RappelSensible />
          <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
          <div className="flex gap-2">
            <Button type="submit" taille="sm" variante="danger" disabled={enCours}>
              {enCours ? "Envoi…" : "Envoyer le signalement"}
            </Button>
            <Button type="button" taille="sm" variante="fantome" onClick={() => setOuvert(false)}>
              Annuler
            </Button>
          </div>
          <p className="text-xs text-texte-doux">
            Consulte les <a href="/regles" className="underline">règles de la communauté</a>.
          </p>
        </form>
      )}
    </div>
  );
}
