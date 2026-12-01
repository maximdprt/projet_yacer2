"use client";
import { useState } from "react";
import Link from "next/link";
import { Archive, BellOff, Mail, MailOpen, Trash2 } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/ui/toast";
import { useEtatPresence } from "@/lib/realtime/presence";
import { archiver, marquerLu, marquerNonLu, mettreEnSourdine, quitterConversation } from "@/lib/actions/messagerie";
import { cn } from "@/lib/utils";
import { dateListe } from "./format";
import type { LigneConversation as Ligne } from "@/lib/types";

/**
 * Une ligne de la liste des conversations, comme LinkedIn :
 * avatar 56 px + présence, nom (gras si non lu), date à droite, aperçu sur 2 lignes,
 * point violet si non lu ; au survol : Archiver, Marquer comme non lu, Sourdine, Supprimer.
 */
export function LigneConversation({
  ligne,
  actif = false,
  href,
  onOuvrir,
  onChange,
}: {
  ligne: Ligne;
  actif?: boolean;
  href?: string;
  onOuvrir?: () => void;
  onChange?: () => void;
}) {
  const presence = useEtatPresence(ligne.interlocuteur_id);
  const toast = useToast();
  const [confirmer, setConfirmer] = useState(false);
  const nonLu = ligne.nb_non_lus > 0;
  const nom = `${ligne.interlocuteur_prenom} ${ligne.interlocuteur_nom}`;

  async function executer(promesse: Promise<{ ok: boolean; message?: string; erreur?: string }>) {
    const r = await promesse;
    if (r.ok) {
      if (r.message) toast(r.message);
      onChange?.();
    } else toast(r.erreur ?? "Action impossible.", "erreur");
  }

  const contenu = (
    <>
      <Avatar
        prenom={ligne.interlocuteur_prenom}
        nom={ligne.interlocuteur_nom}
        githubPseudo={ligne.interlocuteur_github}
        taille="conv"
        presence={presence}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-sm", nonLu ? "font-medium text-texte" : "text-texte")}>{nom}</span>
          <span className="shrink-0 text-xs text-texte-doux">{dateListe(ligne.dernier_created_at ?? ligne.dernier_message_at)}</span>
        </span>
        <span
          className={cn(
            "mt-0.5 line-clamp-2 text-xs",
            nonLu ? "font-medium text-texte" : "text-texte-doux",
          )}
        >
          {ligne.sourdine && <BellOff className="mr-1 inline h-3 w-3" aria-label="En sourdine" />}
          {ligne.apercu}
        </span>
      </span>
      {nonLu && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-violet" aria-label="Non lu" role="img" />}
    </>
  );

  const classes = cn(
    "flex w-full items-start gap-3 border-l-2 px-3 py-3 text-left transition-colors",
    actif ? "border-vert bg-vert-clair/40" : "border-transparent hover:bg-fond",
  );

  return (
    <li className="group relative">
      {href ? (
        <Link href={href} className={classes} aria-current={actif ? "true" : undefined}>
          {contenu}
        </Link>
      ) : (
        <button type="button" onClick={onOuvrir} className={classes}>
          {contenu}
        </button>
      )}

      {/* Actions au survol (et au focus clavier). */}
      <div className="absolute right-2 top-2 hidden items-center gap-0.5 rounded-full border border-bordure bg-white p-0.5 shadow-sm group-focus-within:flex group-hover:flex">
        {confirmer ? (
          <>
            <button
              type="button"
              className="rounded-full px-2 py-1 text-xs text-alerte hover:bg-fond"
              onClick={() => void executer(quitterConversation(ligne.conversation_id))}
            >
              Confirmer la suppression
            </button>
            <button type="button" className="rounded-full px-2 py-1 text-xs hover:bg-fond" onClick={() => setConfirmer(false)}>
              Annuler
            </button>
          </>
        ) : (
          <>
            <BoutonIcone
              libelle={ligne.archivee ? "Désarchiver" : "Archiver"}
              onClick={() => void executer(archiver(ligne.conversation_id, !ligne.archivee))}
            >
              <Archive className="h-4 w-4" aria-hidden />
            </BoutonIcone>
            <BoutonIcone
              libelle={nonLu ? "Marquer comme lu" : "Marquer comme non lu"}
              onClick={() => void executer(nonLu ? marquerLu(ligne.conversation_id) : marquerNonLu(ligne.conversation_id))}
            >
              {nonLu ? <MailOpen className="h-4 w-4" aria-hidden /> : <Mail className="h-4 w-4" aria-hidden />}
            </BoutonIcone>
            <BoutonIcone
              libelle={ligne.sourdine ? "Retirer la sourdine" : "Mettre en sourdine"}
              onClick={() => void executer(mettreEnSourdine(ligne.conversation_id, !ligne.sourdine))}
            >
              <BellOff className="h-4 w-4" aria-hidden />
            </BoutonIcone>
            <BoutonIcone libelle="Supprimer" onClick={() => setConfirmer(true)}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </BoutonIcone>
          </>
        )}
      </div>
    </li>
  );
}

function BoutonIcone({ libelle, onClick, children }: { libelle: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={libelle}
      aria-label={libelle}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className="flex h-7 w-7 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
    >
      {children}
    </button>
  );
}
