"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { proposerEchange } from "@/lib/actions/portes";
import { Button } from "@/components/ui/button";
import { Aide, Input, Label, MessageFormulaire, RappelSensible, Textarea } from "@/components/ui/champs";
import type { ResultatAction } from "@/lib/types";

/**
 * Proposer un échange (porte n° 2) : un message + un lien de prise de rendez-vous.
 * Ouvre une conversation avec une carte « Choisir un créneau ». Aucune donnée du junior n'est transmise.
 */
export function FormulaireEchange({ projetId }: { projetId: string }) {
  const [etat, action, enCours] = useActionState<ResultatAction | null, FormData>(proposerEchange, null);

  if (etat?.ok) {
    return (
      <div role="status" className="rounded-lg bg-vert-clair p-3 text-sm text-vert-texte">
        {etat.message}{" "}
        <Link href="/messagerie" className="font-medium underline">
          Ouvrir la messagerie
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3 rounded-[16px] border border-vert/40 bg-vert-clair/50 p-4">
      <input type="hidden" name="projet_id" value={projetId} />
      <h3 className="flex items-center gap-2 text-sm font-medium text-vert-texte">
        <CalendarClock className="h-4 w-4" aria-hidden />
        Proposer un échange
      </h3>
      <div>
        <Label htmlFor="echange-message">Ton message</Label>
        <Textarea id="echange-message" name="message" required maxLength={1000} className="bg-white" />
        <RappelSensible />
      </div>
      <div>
        <Label htmlFor="echange-lien">Ton lien de prise de rendez-vous</Label>
        <Input id="echange-lien" name="lien_rdv" type="url" required placeholder="https://cal.com/… ou https://calendly.com/…" className="bg-white" />
        <Aide>Le junior choisira un créneau depuis la messagerie.</Aide>
      </div>
      <p className="text-xs text-vert-texte">Rien n&apos;est envoyé sans l&apos;accord du junior : aucune de ses données ne t&apos;est transmise.</p>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
      <Button type="submit" variante="echange" disabled={enCours}>
        {enCours ? "Envoi…" : "Proposer un échange"}
      </Button>
    </form>
  );
}
