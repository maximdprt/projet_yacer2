"use client";

import { useState, useTransition } from "react";
import { afficherRecommandation, accepterPorte, refuserPorte, repondreTransmission } from "@/lib/actions/portes";
import { Button } from "@/components/ui/button";
import { MessageFormulaire } from "@/components/ui/champs";
import { Confettis } from "@/components/ui/confettis";
import type { ResultatAction } from "@/lib/types";

/** Exécute une action serveur et affiche son résultat. */
function useActionDemande() {
  const [enCours, demarrer] = useTransition();
  const [resultat, setResultat] = useState<ResultatAction | null>(null);
  const lancer = (fn: () => Promise<ResultatAction>) =>
    demarrer(async () => {
      setResultat(await fn());
    });
  return { enCours, resultat, lancer };
}

/** Choix 1 (recommandation) : afficher ou non sur mon profil. */
export function ChoixAffichage({
  porteId,
  affichee,
  statut,
  premiere = false,
}: {
  porteId: string;
  affichee: boolean;
  statut: string;
  /** Première porte du junior : confettis discrets à l'acceptation. */
  premiere?: boolean;
}) {
  const { enCours, resultat, lancer } = useActionDemande();
  return (
    <div className="space-y-2">
      <Confettis actif={premiere && !!resultat?.ok && statut === "en_attente"} />
      <div className="flex flex-wrap gap-2">
        {affichee ? (
          <Button variante="secondaire" taille="sm" disabled={enCours} onClick={() => lancer(() => afficherRecommandation(porteId, false))}>
            Retirer de mon profil
          </Button>
        ) : (
          <Button variante="recommandation" taille="sm" disabled={enCours} onClick={() => lancer(() => afficherRecommandation(porteId, true))}>
            Afficher sur mon profil
          </Button>
        )}
        {statut === "en_attente" && (
          <Button variante="fantome" taille="sm" disabled={enCours} onClick={() => lancer(() => refuserPorte(porteId))}>
            Refuser
          </Button>
        )}
      </div>
      <MessageFormulaire erreur={resultat && !resultat.ok ? resultat.erreur : null} succes={resultat?.ok ? resultat.message : null} />
    </div>
  );
}

/**
 * Choix 2 (si le pro l'a demandé) : accepter la transmission.
 * Le texte EXACT du consentement est affiché avant le clic.
 */
export function ChoixTransmission({
  porteId,
  texteConsentement,
  accordEnCours,
}: {
  porteId: string;
  texteConsentement: string | null;
  accordEnCours: boolean;
}) {
  const { enCours, resultat, lancer } = useActionDemande();
  return (
    <div className="space-y-2 rounded-lg border border-corail/40 bg-white p-3">
      {texteConsentement && (
        <blockquote className="border-l-2 border-corail pl-3 text-sm italic text-texte">« {texteConsentement} »</blockquote>
      )}
      <p className="text-xs text-texte-doux">
        Tu peux retirer ton accord à tout moment. Chaque accord et chaque retrait sont enregistrés (date, destinataire, contenu, finalité).
      </p>
      <div className="flex flex-wrap gap-2">
        {accordEnCours ? (
          <Button variante="danger" taille="sm" disabled={enCours} onClick={() => lancer(() => repondreTransmission(porteId, false))}>
            Retirer mon accord
          </Button>
        ) : (
          <Button variante="recommandation" taille="sm" disabled={enCours || !texteConsentement} onClick={() => lancer(() => repondreTransmission(porteId, true))}>
            J&apos;accepte la transmission
          </Button>
        )}
      </div>
      <MessageFormulaire erreur={resultat && !resultat.ok ? resultat.erreur : null} succes={resultat?.ok ? resultat.message : null} />
    </div>
  );
}

/** Échange : accepter ou refuser (le créneau se choisit dans la messagerie). */
export function ChoixEchange({ porteId, statut, premiere = false }: { porteId: string; statut: string; premiere?: boolean }) {
  const { enCours, resultat, lancer } = useActionDemande();
  if (statut !== "en_attente" && !resultat?.ok) return null;
  return (
    <div className="space-y-2">
      <Confettis actif={premiere && !!resultat?.ok} />
      <div className="flex flex-wrap gap-2">
        <Button variante="echange" taille="sm" disabled={enCours} onClick={() => lancer(() => accepterPorte(porteId))}>
          Accepter l&apos;échange
        </Button>
        <Button variante="fantome" taille="sm" disabled={enCours} onClick={() => lancer(() => refuserPorte(porteId))}>
          Refuser
        </Button>
      </div>
      <MessageFormulaire erreur={resultat && !resultat.ok ? resultat.erreur : null} succes={resultat?.ok ? resultat.message : null} />
    </div>
  );
}

/** Retrait d'un accord depuis l'historique des transmissions. */
export function BoutonRetirerAccord({ porteId }: { porteId: string }) {
  const { enCours, resultat, lancer } = useActionDemande();
  if (resultat?.ok) return <span className="text-xs text-vert-texte">{resultat.message}</span>;
  return (
    <Button variante="danger" taille="sm" disabled={enCours} onClick={() => lancer(() => repondreTransmission(porteId, false))}>
      Retirer mon accord
    </Button>
  );
}
