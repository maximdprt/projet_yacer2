"use client";
import Link from "next/link";
import { ArrowLeft, ChevronDown, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BoutonSignaler } from "@/components/signaler";
import { useToast } from "@/components/ui/toast";
import { useEtatPresence } from "@/lib/realtime/presence";
import { useDiscussion } from "@/lib/realtime/discussion";
import { useEcrit } from "@/lib/realtime/ecrit";
import { archiver, bloquer, mettreEnSourdine, reagir, retirerReaction, supprimerMessage } from "@/lib/actions/messagerie";
import { cn } from "@/lib/utils";
import type { MonProfil, ReactionMessage } from "@/lib/types";
import { FilDiscussion } from "./fil-discussion";
import { Menu } from "./menu";
import { ZoneSaisie } from "./zone-saisie";

/**
 * Une discussion complète (en-tête, fil, saisie), utilisée dans une fenêtre ancrée
 * (variante « fenetre ») ou dans la page /messagerie (variante « page »).
 */
export function Discussion({
  conversationId,
  moi,
  variante,
  active = true,
  reduite = false,
  onReduire,
  onFermer,
}: {
  conversationId: string;
  moi: MonProfil;
  variante: "fenetre" | "page";
  active?: boolean;
  reduite?: boolean;
  onReduire?: () => void;
  onFermer?: () => void;
}) {
  const toast = useToast();
  const d = useDiscussion(conversationId, moi.id, active && !reduite);
  const { quiEcrit, signalerFrappe, signalerEnvoi } = useEcrit(conversationId, { id: moi.id, prenom: moi.prenom });
  const infos = d.infos;
  const presence = useEtatPresence(infos?.interlocuteur_id);

  const autre = infos
    ? {
        id: infos.interlocuteur_id,
        prenom: infos.interlocuteur_prenom,
        nom: infos.interlocuteur_nom,
        github_pseudo: infos.interlocuteur_github,
        pseudo: infos.interlocuteur_pseudo,
      }
    : null;

  async function action(promesse: Promise<{ ok: boolean; message?: string; erreur?: string }>, maj?: () => void) {
    const r = await promesse;
    if (r.ok) {
      maj?.();
      if (r.message) toast(r.message);
    } else toast(r.erreur ?? "Action impossible.", "erreur");
  }

  const fenetre = variante === "fenetre";

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {/* En-tête : avatar + présence, nom, titre ; « … », Réduire, Fermer. */}
      <div
        className={cn(
          "flex shrink-0 items-center gap-2 border-b border-bordure",
          fenetre ? "h-12 cursor-pointer px-2" : "px-4 py-3",
        )}
        onClick={fenetre ? onReduire : undefined}
      >
        {!fenetre && (
          <Link href="/messagerie" aria-label="Toutes les conversations" className="rounded-full p-1 hover:bg-fond md:hidden">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Link>
        )}
        {infos ? (
          <>
            <Avatar
              prenom={infos.interlocuteur_prenom}
              nom={infos.interlocuteur_nom}
              githubPseudo={infos.interlocuteur_github}
              statut={fenetre ? null : infos.interlocuteur_statut}
              taille={fenetre ? "sm" : "md"}
              presence={presence}
            />
            <div className="min-w-0 flex-1">
              <Link
                href={`/in/${infos.interlocuteur_pseudo}`}
                onClick={(e) => e.stopPropagation()}
                className="block truncate text-sm font-medium hover:underline"
              >
                {infos.interlocuteur_prenom} {infos.interlocuteur_nom}
              </Link>
              <p className="truncate text-xs text-texte-doux">
                {presence === "en_ligne" ? "En ligne" : infos.interlocuteur_titre}
              </p>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center gap-2">
            <span className="squelette h-8 w-8 rounded-full" />
            <span className="squelette h-3 w-24" />
          </div>
        )}
        <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
          {infos && (
            <Menu
              libelle="Options de la conversation"
              elements={[
                { libelle: "Voir le profil", href: `/in/${infos.interlocuteur_pseudo}` },
                {
                  libelle: infos.sourdine ? "Retirer la sourdine" : "Mettre en sourdine",
                  action: () =>
                    void action(mettreEnSourdine(conversationId, !infos.sourdine), () =>
                      d.majLocale.infos({ sourdine: !infos.sourdine }),
                    ),
                },
                {
                  libelle: infos.archivee ? "Désarchiver" : "Archiver",
                  action: () =>
                    void action(archiver(conversationId, !infos.archivee), () => d.majLocale.infos({ archivee: !infos.archivee })),
                },
                {
                  libelle: infos.bloque_par_moi ? `Débloquer ${infos.interlocuteur_prenom}` : `Bloquer ${infos.interlocuteur_prenom}`,
                  danger: !infos.bloque_par_moi,
                  action: () =>
                    void action(bloquer(conversationId, !infos.bloque_par_moi), () =>
                      d.majLocale.infos({ bloque_par_moi: !infos.bloque_par_moi }),
                    ),
                },
              ]}
              contenuSupplementaire={<BoutonSignaler cibleType="conversation" cibleId={conversationId} />}
            />
          )}
          {fenetre && (
            <>
              <button
                type="button"
                aria-label={reduite ? "Agrandir" : "Réduire"}
                onClick={onReduire}
                className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond"
              >
                <ChevronDown className={cn("h-5 w-5 transition-transform", reduite && "rotate-180")} aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Fermer la conversation"
                onClick={onFermer}
                className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>

      {!reduite && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {d.chargement || !autre ? (
              <div className="space-y-3 p-4">
                <span className="squelette block h-4 w-2/3" />
                <span className="squelette block h-4 w-1/2" />
                <span className="squelette block h-4 w-3/4" />
              </div>
            ) : (
              <FilDiscussion
                moi={{ id: moi.id, prenom: moi.prenom, nom: moi.nom, github_pseudo: moi.github_pseudo }}
                autre={autre}
                messages={d.messages}
                reactions={d.reactions}
                projets={d.projets}
                portes={d.portes}
                autreDernierLu={infos?.autre_dernier_lu_at ?? null}
                quiEcrit={quiEcrit}
                onReessayer={(m) => void d.envoyer(m.contenu, m.type as "texte" | "like" | "post", m.projet_id, m.id)}
                onSupprimer={(id) => {
                  d.majLocale.supprimer(id);
                  void action(supprimerMessage(id));
                }}
                onReagir={(messageId, emoji, dejaReagi) => {
                  if (dejaReagi) {
                    d.majLocale.retirerReaction(messageId, emoji);
                    void action(retirerReaction(messageId, emoji));
                  } else {
                    d.majLocale.ajouterReaction({
                      message_id: messageId,
                      profil_id: moi.id,
                      emoji: emoji as ReactionMessage["emoji"],
                      created_at: new Date().toISOString(),
                    });
                    void action(reagir(messageId, emoji));
                  }
                }}
              />
            )}
          </div>
          <ZoneSaisie
            moiId={moi.id}
            compacte={fenetre}
            desactive={!!infos && (infos.bloque_par_moi || infos.bloque_par_autre)}
            raisonDesactive={
              infos?.bloque_par_moi
                ? `Tu as bloqué ${infos.interlocuteur_prenom}. Débloque-le depuis le menu « … » pour écrire.`
                : "Cette conversation est bloquée : tu ne peux plus y écrire."
            }
            onFrappe={signalerFrappe}
            onEnvoyer={(contenu, type, projetId) => {
              signalerEnvoi();
              void d.envoyer(contenu, type, projetId ?? null);
            }}
          />
        </>
      )}
    </div>
  );
}
