"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supprimerMonCompte } from "@/lib/actions/reglages";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";

/** « Supprimer mon compte » avec une fenêtre de confirmation (RGPD : suppression en cascade). */
export function SupprimerCompte() {
  const [ouvert, setOuvert] = useState(false);
  const [enCours, demarrer] = useTransition();

  function confirmer() {
    demarrer(async () => {
      const r = await supprimerMonCompte();
      if (r && !r.ok) {
        toast.error(r.erreur);
        setOuvert(false);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-[14px] font-medium text-red-600 hover:border-red-600"
      >
        <Trash2 className="size-4" aria-hidden /> Supprimer mon compte
      </button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent>
          <DialogTitle>Supprimer ton compte ?</DialogTitle>
          <DialogDescription>
            Ton profil, tes posts, tes médias, tes messages, tes candidatures et ton CV seront effacés définitivement. Cette action est
            irréversible.
          </DialogDescription>
          <DialogFooter>
            <button type="button" onClick={() => setOuvert(false)} className="h-10 rounded-full border border-border px-4 text-[14px] font-medium">
              Annuler
            </button>
            <button
              type="button"
              onClick={confirmer}
              disabled={enCours}
              className="h-10 rounded-full bg-red-600 px-4 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {enCours ? "Suppression…" : "Supprimer définitivement"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
