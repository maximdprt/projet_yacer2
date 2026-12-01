"use client";
import { useActionState, useRef } from "react";
import { seConnecter } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Comptes de démo affichés sous le formulaire (cadrage, section 10) : un clic remplit les champs.
const COMPTES_DEMO = [
  { email: "etudiant@demo.fr", libelle: "Étudiante", nom: "Léa Martin" },
  { email: "recruteur@demo.fr", libelle: "Recruteur", nom: "Karim · Ubisoft" },
  { email: "ecole@demo.fr", libelle: "École", nom: "Eugenia School" },
];

export function FormulaireConnexion({ suite }: { suite?: string }) {
  const [etat, action, enCours] = useActionState(seConnecter, null);
  const email = useRef<HTMLInputElement>(null);
  const mdp = useRef<HTMLInputElement>(null);

  function remplir(adresse: string) {
    if (email.current) email.current.value = adresse;
    if (mdp.current) mdp.current.value = "Demo2026!";
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5">
      <h2 className="text-[18px] font-semibold text-noir">Se connecter</h2>
      <form action={action} className="mt-4 space-y-3">
        <input type="hidden" name="suite" value={suite ?? ""} />
        <label className="block">
          <span className="sr-only">E-mail</span>
          <Input ref={email} name="email" type="email" placeholder="E-mail" autoComplete="email" required />
        </label>
        <label className="block">
          <span className="sr-only">Mot de passe</span>
          <Input ref={mdp} name="mot_de_passe" type="password" placeholder="Mot de passe" autoComplete="current-password" required />
        </label>
        {etat && !etat.ok && (
          <p role="alert" className="text-[13px] text-destructive">
            {etat.erreur}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={enCours}>
          {enCours ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <div className="mt-5 border-t border-border pt-4">
        <p className="text-[12px] font-medium uppercase tracking-wide text-gris-500">Comptes de démo · mot de passe Demo2026!</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {COMPTES_DEMO.map((c) => (
            <button
              key={c.email}
              type="button"
              onClick={() => remplir(c.email)}
              className="min-h-11 rounded-xl border border-border px-2 py-2 text-left hover:bg-gris-50"
            >
              <span className="block text-[13px] font-semibold text-noir">{c.libelle}</span>
              <span className="block truncate text-[11px] text-gris-500">{c.nom}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
