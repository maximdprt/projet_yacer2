import { BadgeCheck, Briefcase } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LIBELLES_STATUT } from "@/lib/constantes";
import type { Statut } from "@/lib/types";

type MembreBadge = {
  statut: Statut;
  pro_verifie: boolean;
  recrute: boolean;
  poste: string | null;
  entreprise?: { nom: string } | null;
};

/** Badge « Pro · poste, entreprise » pour un pro vérifié, sinon le statut ; plus « Je recrute ». */
export function BadgesMembre({ membre, entrepriseNom }: { membre: MembreBadge; entrepriseNom?: string | null }) {
  const entreprise = entrepriseNom ?? membre.entreprise?.nom ?? null;
  const detailPro = [membre.poste, entreprise].filter(Boolean).join(", ");
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {membre.pro_verifie ? (
        <Badge couleur="ambre" title="Pro vérifié">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
          {detailPro ? `Pro · ${detailPro}` : "Pro vérifié"}
        </Badge>
      ) : (
        <Badge couleur={membre.statut === "en_alternance" ? "vert" : membre.statut === "en_poste" ? "gris" : "violet"}>
          {LIBELLES_STATUT[membre.statut]}
        </Badge>
      )}
      {membre.recrute && (
        <Badge couleur="rose">
          <Briefcase className="h-3.5 w-3.5" aria-hidden />
          Je recrute
        </Badge>
      )}
    </span>
  );
}

/** Badge neutre pour les données de démo. */
export function BadgeDemo() {
  return (
    <Badge couleur="gris" title="Donnée fictive de démonstration">
      Démo
    </Badge>
  );
}
