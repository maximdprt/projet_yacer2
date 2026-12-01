"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { supprimerProjet } from "@/lib/actions/projets";
import { Button } from "@/components/ui/button";

/** Suppression d'un projet par son auteur (avec confirmation). */
export function BoutonSupprimerProjet({ projetId }: { projetId: string }) {
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  return (
    <Button
      variante="danger"
      taille="sm"
      disabled={enCours}
      onClick={() => {
        if (!window.confirm("Supprimer définitivement ce projet, ses commentaires et ses likes ?")) return;
        demarrer(async () => {
          const r = await supprimerProjet(projetId);
          if (r.ok) router.push("/fil");
        });
      }}
    >
      <Trash2 className="h-4 w-4" aria-hidden />
      Supprimer
    </Button>
  );
}
