"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { signaler } from "@/lib/actions/posts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const RAISONS = ["Contenu inapproprié ou haineux", "Spam ou arnaque", "Faux profil ou usurpation", "Plagiat d'un projet", "Autre"];

/** Signaler un contenu (DSA) : posts, commentaires, profils, messages et offres. Voir /regles. */
export function DialogueSignaler({
  ouvert,
  onOuvertChange,
  cibleType,
  cibleId,
}: {
  ouvert: boolean;
  onOuvertChange: (o: boolean) => void;
  cibleType: "post" | "commentaire" | "profil" | "message" | "offre";
  cibleId: string;
}) {
  const [raison, setRaison] = useState(RAISONS[0]);
  const [detail, setDetail] = useState("");
  const [enCours, demarrer] = useTransition();

  return (
    <Dialog open={ouvert} onOpenChange={onOuvertChange}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="text-[18px] font-semibold">Signaler</DialogTitle>
        <DialogDescription className="text-[14px] text-gris-600">
          L&apos;équipe de modération regarde chaque signalement. Le membre signalé n&apos;est pas prévenu.
        </DialogDescription>
        <div className="space-y-2">
          {RAISONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRaison(r)}
              aria-pressed={raison === r}
              className={cn("flex min-h-11 w-full items-center rounded-xl border px-3 text-left text-[14px]", raison === r ? "border-noir bg-gris-50 font-medium" : "border-border")}
            >
              {r}
            </button>
          ))}
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value.slice(0, 500))}
            placeholder="Précisions (facultatif)"
            rows={2}
            className="w-full rounded-xl border border-border px-3 py-2 text-[14px]"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOuvertChange(false)}>
            Annuler
          </Button>
          <Button
            disabled={enCours}
            onClick={() =>
              demarrer(async () => {
                const r = await signaler({ cibleType, cibleId, raison: detail ? `${raison} — ${detail}` : raison });
                if (!r.ok) return void toast.error(r.erreur);
                toast.success(r.message);
                onOuvertChange(false);
              })
            }
          >
            Envoyer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
