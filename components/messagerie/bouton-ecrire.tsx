"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label, MessageFormulaire, RappelSensible, Textarea } from "@/components/ui/champs";
import { demarrerConversation } from "@/lib/actions/messagerie";

/**
 * Bouton « Envoyer un message » d'un profil.
 * peutEcrire est calculé côté serveur avec rpc("peut_ecrire") ; la base revérifie de toute façon.
 */
export function BoutonEcrire({ destId, peutEcrire }: { destId: string; peutEcrire: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const [contenu, setContenu] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const router = useRouter();

  if (!peutEcrire) {
    return (
      <span className="inline-flex flex-col">
        <Button variante="secondaire" disabled aria-describedby={`ecrire-aide-${destId}`}>
          <MessageSquare className="h-4 w-4" aria-hidden />
          Message
        </Button>
        <span id={`ecrire-aide-${destId}`} className="mt-1 max-w-[220px] text-xs text-texte-doux">
          Tu pourras écrire à ce membre quand il aura interagi avec toi.
        </span>
      </span>
    );
  }

  if (!ouvert) {
    return (
      <Button variante="secondaire" onClick={() => setOuvert(true)}>
        <MessageSquare className="h-4 w-4" aria-hidden />
        Message
      </Button>
    );
  }

  function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    demarrer(async () => {
      const r = await demarrerConversation(destId, contenu);
      if (r.ok && r.donnees) {
        router.push(`/messages/${r.donnees}`);
      } else if (!r.ok) {
        setErreur(r.erreur);
      }
    });
  }

  return (
    <form onSubmit={envoyer} className="w-full max-w-md space-y-2 rounded-[12px] border border-bordure bg-white p-3">
      <Label htmlFor={`premier-message-${destId}`}>Ton premier message</Label>
      <Textarea
        id={`premier-message-${destId}`}
        value={contenu}
        onChange={(e) => setContenu(e.target.value)}
        maxLength={2000}
        required
        autoFocus
        placeholder="Présente-toi en quelques mots et explique pourquoi tu écris."
      />
      <RappelSensible />
      <MessageFormulaire erreur={erreur} />
      <div className="flex justify-end gap-2">
        <Button variante="fantome" onClick={() => setOuvert(false)} disabled={enCours}>
          Annuler
        </Button>
        <Button type="submit" disabled={enCours || contenu.trim().length === 0}>
          {enCours ? "Envoi…" : "Envoyer"}
        </Button>
      </div>
    </form>
  );
}
