"use client";
import { useActionState } from "react";
import { Mail } from "lucide-react";
import { envoyerLienMagique } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Aide, Input, Label, MessageFormulaire } from "@/components/ui/champs";

/** Formulaire de connexion par lien magique. */
export function FormulaireConnexion({ suite }: { suite: string }) {
  const [etat, action, enCours] = useActionState(envoyerLienMagique, null);

  if (etat?.ok) {
    return (
      <div className="space-y-3 text-center">
        <Mail className="mx-auto h-10 w-10 text-violet" aria-hidden />
        <MessageFormulaire succes={etat.message} />
        <Aide>Le lien est valable une heure. Pense à regarder dans tes courriers indésirables.</Aide>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="suite" value={suite} />
      <div>
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="prenom@exemple.fr" />
        <Aide>Pas de mot de passe : on t&apos;envoie un lien de connexion.</Aide>
      </div>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
      <Button type="submit" taille="lg" className="w-full" disabled={enCours}>
        {enCours ? "Envoi en cours…" : "Recevoir mon lien de connexion"}
      </Button>
    </form>
  );
}
