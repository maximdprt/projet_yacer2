"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareText } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { ouvrirConversation } from "@/lib/actions/messagerie";
import { ouvrirFenetre } from "@/lib/realtime/fenetres";
import { cn } from "@/lib/utils";

/**
 * Bouton « Message » (profil, cartes) : ouvre ou retrouve la conversation, puis
 * l'affiche dans une fenêtre ancrée sur ordinateur, ou sur /messagerie/<id> sur mobile.
 * Désactivé, avec une explication, si peut_ecrire() ne l'autorise pas.
 */
export function BoutonMessage({
  destId,
  peutEcrire,
  className,
}: {
  destId: string;
  peutEcrire: boolean;
  className?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [enCours, demarrer] = useTransition();
  const [aide, setAide] = useState(false);

  if (!peutEcrire) {
    return (
      <span className={cn("relative inline-flex", className)}>
        <button
          type="button"
          aria-disabled
          onClick={() => setAide((a) => !a)}
          className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-full border border-bordure px-4 text-sm font-medium text-texte-doux"
        >
          <MessageSquareText className="h-4 w-4" aria-hidden />
          Message
        </button>
        {aide && (
          <span role="status" className="absolute left-0 top-11 z-20 w-64 rounded-[12px] border border-bordure bg-white p-3 text-xs text-texte-doux shadow-lg">
            Tu pourras écrire à ce membre quand il aura interagi avec toi (conseil, porte ouverte), si vous vous suivez
            mutuellement, ou s&apos;il est visible par les recruteurs et que tu es en poste.
          </span>
        )}
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() =>
        demarrer(async () => {
          const r = await ouvrirConversation(destId);
          if (!r.ok || !r.donnees) {
            toast(r.ok ? "Action impossible." : r.erreur, "erreur");
            return;
          }
          if (window.matchMedia("(min-width: 768px)").matches) ouvrirFenetre(r.donnees);
          else router.push(`/messagerie/${r.donnees}`);
        })
      }
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full bg-violet px-4 text-sm font-medium text-white hover:bg-violet-texte disabled:opacity-60",
        className,
      )}
    >
      <MessageSquareText className="h-4 w-4" aria-hidden />
      Message
    </button>
  );
}
