"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lienPreuve, validerPreuve } from "@/lib/actions/ecole";

/** Boutons d'une preuve : consulter le PDF (URL signée 60 s), valider, refuser. */
export function ActionsPreuve({ preuveId, aValider, aFichier }: { preuveId: string; aValider: boolean; aFichier: boolean }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [lien, setLien] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const router = useRouter();

  function consulter() {
    setErreur(null);
    demarrer(async () => {
      const r = await lienPreuve(preuveId);
      if (r.ok && r.donnees) {
        setLien(r.donnees);
        // Peut être bloqué par le navigateur : le lien de secours reste affiché 60 s.
        window.open(r.donnees, "_blank", "noopener,noreferrer");
        setTimeout(() => setLien(null), 60_000);
      } else if (!r.ok) setErreur(r.erreur);
    });
  }

  function decider(valider: boolean) {
    setErreur(null);
    demarrer(async () => {
      const r = await validerPreuve(preuveId, valider);
      if (r.ok) router.refresh();
      else setErreur(r.erreur);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {aFichier && (
        <Button variante="fantome" taille="sm" onClick={consulter} disabled={enCours}>
          <FileText className="h-4 w-4" aria-hidden /> Voir le PDF
        </Button>
      )}
      {aValider && (
        <>
          <Button variante="echange" taille="sm" onClick={() => decider(true)} disabled={enCours}>
            <Check className="h-4 w-4" aria-hidden /> Valider
          </Button>
          <Button variante="danger" taille="sm" onClick={() => decider(false)} disabled={enCours}>
            <X className="h-4 w-4" aria-hidden /> Refuser
          </Button>
        </>
      )}
      {lien && (
        <a href={lien} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-texte underline">
          Ouvrir le PDF (lien valable 60 s)
        </a>
      )}
      {erreur && (
        <span role="alert" className="text-xs text-rose-texte">
          {erreur}
        </span>
      )}
    </div>
  );
}
