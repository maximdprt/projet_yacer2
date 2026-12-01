"use client";
import { useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { regenererCodeEcole } from "@/lib/actions/ecole";

// L'origine ne change pas pendant la visite : rien à écouter.
const sAbonner = () => () => {};

/** Lien d'invitation /rejoindre/[code] : copier, ou créer un nouveau lien (l'ancien cesse de marcher). */
export function LienInvitation({ codeInitial }: { codeInitial: string }) {
  const [code, setCode] = useState(codeInitial);
  const [enCours, demarrer] = useTransition();
  // L'adresse du site n'est connue que dans le navigateur (localhost, Vercel…) : vide côté serveur.
  const origine = useSyncExternalStore(sAbonner, () => window.location.origin, () => "");
  const lien = `${origine}/rejoindre/${code}`;

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      toast.success("Lien copié.");
    } catch {
      toast.error("Copie impossible : sélectionnez le lien à la main.");
    }
  }

  function regenerer() {
    demarrer(async () => {
      const r = await regenererCodeEcole();
      if (!r.ok) {
        toast.error(r.erreur);
        return;
      }
      setCode(r.donnees!.code);
      toast.success("Nouveau lien créé. L'ancien ne fonctionne plus.");
    });
  }

  return (
    <div className="space-y-3">
      <label htmlFor="lien-invitation" className="text-[13px] font-medium text-gris-600">
        Lien à partager avec vos élèves
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="lien-invitation"
          readOnly
          value={lien}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-gris-50 px-3.5 font-mono text-[13.5px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button onClick={copier}>
          <Copy aria-hidden /> Copier
        </Button>
      </div>
      <p className="font-mono text-[12.5px] text-gris-500">Code : {code}</p>
      <Button variant="outline" size="sm" onClick={regenerer} disabled={enCours}>
        <RefreshCw aria-hidden /> Créer un nouveau lien
      </Button>
    </div>
  );
}
