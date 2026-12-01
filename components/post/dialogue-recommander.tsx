"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { recommander, retirerRecommandation } from "@/lib/actions/posts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/**
 * Fenêtre « Recommander » : un mot facultatif (280 caractères maximum).
 * Une recommandation par personne et par profil ; on peut la retirer.
 */
export function DialogueRecommander({
  ouvert,
  onOuvertChange,
  cible,
  postId,
  dejaRecommande,
  onChange,
}: {
  ouvert: boolean;
  onOuvertChange: (o: boolean) => void;
  cible: { id: string; prenom: string };
  postId?: string | null;
  dejaRecommande: boolean;
  onChange: (recommande: boolean) => void;
}) {
  const [message, setMessage] = useState("");
  const [enCours, demarrer] = useTransition();

  function envoyer() {
    demarrer(async () => {
      const r = await recommander({ cibleId: cible.id, postId: postId ?? null, message });
      if (!r.ok) return void toast.error(r.erreur);
      onChange(true);
      onOuvertChange(false);
      setMessage("");
      toast.success(
        r.donnees?.compte
          ? `Tu as recommandé ${cible.prenom} 🔑`
          : `Recommandation envoyée. Elle comptera quand ton compte sera actif (profil complété depuis 7 jours, ou un premier post).`,
      );
    });
  }

  function retirer() {
    demarrer(async () => {
      const r = await retirerRecommandation(cible.id);
      if (!r.ok) return void toast.error(r.erreur);
      onChange(false);
      onOuvertChange(false);
      toast(`Recommandation retirée.`);
    });
  }

  return (
    <Dialog open={ouvert} onOpenChange={onOuvertChange}>
      <DialogContent className="sm:max-w-md">
        <div className="flex size-11 items-center justify-center rounded-full bg-accent">
          <KeyRound className="size-5 text-accent-foreground" aria-hidden />
        </div>
        <DialogTitle className="text-[18px] font-semibold">
          {dejaRecommande ? `Tu recommandes déjà ${cible.prenom}` : `Recommander ${cible.prenom}`}
        </DialogTitle>
        <DialogDescription className="text-[14px] text-gris-600">
          {dejaRecommande
            ? "Tu peux retirer ta recommandation à tout moment."
            : "Une recommandation aide les recruteurs du secteur à trouver ce profil. Une seule par personne."}
        </DialogDescription>
        {!dejaRecommande && (
          <label className="block">
            <span className="sr-only">Un mot (facultatif)</span>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 280))}
              placeholder="Un mot pour dire pourquoi (facultatif)"
              rows={3}
            />
            <span className="mt-1 block text-right font-mono text-[11px] text-gris-500">{message.length}/280</span>
          </label>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOuvertChange(false)}>
            Annuler
          </Button>
          {dejaRecommande ? (
            <Button variant="outline" onClick={retirer} disabled={enCours}>
              Retirer ma recommandation
            </Button>
          ) : (
            <Button onClick={envoyer} disabled={enCours} className="bg-accent text-accent-foreground hover:bg-accent/85">
              Recommander
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
