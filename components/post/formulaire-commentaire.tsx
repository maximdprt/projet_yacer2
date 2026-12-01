"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { commenter, supprimerCommentaire } from "@/lib/actions/interactions";
import { Button } from "@/components/ui/button";
import { MessageFormulaire, RappelSensible, Textarea } from "@/components/ui/champs";
import type { ResultatAction } from "@/lib/types";

/** Formulaire de commentaire (ou de réponse si parentId est fourni). */
export function FormulaireCommentaire({
  projetId,
  parentId,
  placeholder,
  surEnvoi,
}: {
  projetId: string;
  parentId?: string;
  placeholder?: string;
  surEnvoi?: () => void;
}) {
  const [etat, action, enCours] = useActionState<ResultatAction | null, FormData>(commenter, null);
  const formulaire = useRef<HTMLFormElement>(null);
  const idChamp = `contenu-${parentId ?? projetId}`;

  useEffect(() => {
    if (etat?.ok) {
      formulaire.current?.reset();
      surEnvoi?.();
    }
  }, [etat, surEnvoi]);

  return (
    <form ref={formulaire} action={action} className="space-y-2">
      <input type="hidden" name="projet_id" value={projetId} />
      {parentId && <input type="hidden" name="parent_id" value={parentId} />}
      <label htmlFor={idChamp} className="sr-only">
        {parentId ? "Ta réponse" : "Ton conseil"}
      </label>
      <Textarea
        id={idChamp}
        name="contenu"
        required
        maxLength={1500}
        className="min-h-16"
        placeholder={placeholder ?? "Un conseil, une question, une piste d'amélioration…"}
      />
      <RappelSensible />
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
      <div className="flex justify-end">
        <Button type="submit" taille="sm" disabled={enCours}>
          {enCours ? "Envoi…" : parentId ? "Répondre" : "Publier"}
        </Button>
      </div>
    </form>
  );
}

/** Bouton « Répondre » qui déplie un formulaire de réponse (un seul niveau). */
export function ZoneReponse({ projetId, parentId }: { projetId: string; parentId: string }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        className="rounded-md px-2 py-1 text-xs font-medium text-texte-doux hover:bg-fond"
        aria-expanded={ouvert}
      >
        Répondre
      </button>
      {ouvert && (
        <div className="mt-2">
          <FormulaireCommentaire projetId={projetId} parentId={parentId} placeholder="Ta réponse…" surEnvoi={() => setOuvert(false)} />
        </div>
      )}
    </div>
  );
}

/** Suppression de son propre commentaire. */
export function BoutonSupprimerCommentaire({ commentaireId, projetId }: { commentaireId: string; projetId: string }) {
  const [enCours, demarrer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() => {
        if (window.confirm("Supprimer ce commentaire ?")) {
          demarrer(async () => {
            await supprimerCommentaire(commentaireId, projetId);
          });
        }
      }}
      className="rounded-md px-2 py-1 text-xs text-texte-doux hover:bg-fond"
    >
      Supprimer
    </button>
  );
}
