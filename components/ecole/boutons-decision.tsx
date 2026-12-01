"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { certifierEleve, validerAlternance } from "@/lib/actions/ecole";

/**
 * Boutons « Valider / Refuser » d'une preuve d'alternance, ou « Certifier l'élève /
 * Ce n'est pas un élève » d'une demande de certification. L'élève est prévenu par notification.
 */
export function BoutonsDecision({ type, id, nom }: { type: "alternance" | "certification"; id: string; nom: string }) {
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  const libelles =
    type === "alternance"
      ? { oui: "Valider", non: "Refuser" }
      : { oui: "Certifier l'élève", non: "Ce n'est pas un élève" };

  function decider(decision: boolean) {
    demarrer(async () => {
      const r = type === "alternance" ? await validerAlternance(id, decision) : await certifierEleve(id, decision);
      if (!r.ok) {
        toast.error(r.erreur);
        return;
      }
      toast.success(r.message ?? "C'est fait.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" disabled={enCours} onClick={() => decider(true)} aria-label={`${libelles.oui} : ${nom}`}>
        <Check aria-hidden /> {libelles.oui}
      </Button>
      <Button size="sm" variant="outline" disabled={enCours} onClick={() => decider(false)} aria-label={`${libelles.non} : ${nom}`}>
        <X aria-hidden /> {libelles.non}
      </Button>
    </div>
  );
}
