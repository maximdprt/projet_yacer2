"use client";
import { Fragment, useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CalendarClock, Handshake, RotateCw } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CarteGithub } from "@/components/post/carte-github";
import { BoutonSignaler } from "@/components/signaler";
import { cn } from "@/lib/utils";
import { EMOJIS_REACTION, type ReactionMessage } from "@/lib/types";
import type { MessageAffiche, PorteCarte, ProjetCarte } from "@/lib/realtime/discussion";
import { cleJour, heure, libelleJour } from "./format";
import { Menu } from "./menu";

type Personne = { id: string; prenom: string; nom: string; github_pseudo: string | null; pseudo?: string };

const REGEX_LIEN = /(https?:\/\/[^\s<>"']+)/g;
const REGEX_GITHUB = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/;
const SERIE_MS = 10 * 60 * 1000;

/**
 * Fil d'une discussion, comme LinkedIn :
 * - séparateurs « Aujourd'hui », « Hier », « 30 nov. » ;
 * - nom et avatar au premier message d'une série, messages suivants regroupés ;
 * - heure au survol ; liens cliquables, carte façon terminal pour GitHub ;
 * - cartes spéciales : post envoyé, échange (« Choisir un créneau »), recommandation reçue ;
 * - réactions emoji, suppression de son message, « Vu », « Sacha écrit… ».
 */
export function FilDiscussion({
  moi,
  autre,
  messages,
  reactions,
  projets,
  portes,
  autreDernierLu,
  quiEcrit,
  onReessayer,
  onSupprimer,
  onReagir,
}: {
  moi: Personne;
  autre: Personne;
  messages: MessageAffiche[];
  reactions: ReactionMessage[];
  projets: Record<string, ProjetCarte>;
  portes: Record<string, PorteCarte>;
  autreDernierLu: string | null;
  quiEcrit: string | null;
  onReessayer: (m: MessageAffiche) => void;
  onSupprimer: (id: string) => void;
  onReagir: (messageId: string, emoji: string, dejaReagi: boolean) => void;
}) {
  const basRef = useRef<HTMLDivElement>(null);
  const nbMessages = messages.length;

  // Défilement automatique vers le bas à chaque nouveau message ou « écrit… ».
  useEffect(() => {
    basRef.current?.scrollIntoView({ block: "end" });
  }, [nbMessages, quiEcrit]);

  // « Vu » : mon dernier message lu par l'autre personne.
  const idVu = (() => {
    if (!autreDernierLu) return null;
    const limite = new Date(autreDernierLu).getTime();
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.auteur_id === moi.id && !m.etat && new Date(m.created_at).getTime() <= limite) return m.id;
    }
    return null;
  })();

  const personne = (id: string) => (id === moi.id ? moi : autre);

  return (
    <div className="px-3 py-2" aria-live="polite">
      {messages.length === 0 && (
        <p className="py-8 text-center text-sm text-texte-doux">
          Dis bonjour à {autre.prenom} 👋 Un message court et précis obtient plus souvent une réponse.
        </p>
      )}
      {messages.map((m, i) => {
        const precedent = messages[i - 1];
        const nouveauJour = !precedent || cleJour(precedent.created_at) !== cleJour(m.created_at);
        const debutSerie =
          nouveauJour ||
          !precedent ||
          precedent.auteur_id !== m.auteur_id ||
          new Date(m.created_at).getTime() - new Date(precedent.created_at).getTime() > SERIE_MS ||
          m.type !== "texte" ||
          precedent.type !== "texte";
        const auteur = personne(m.auteur_id);
        const reactionsDuMessage = reactions.filter((r) => r.message_id === m.id);

        return (
          <Fragment key={m.id}>
            {nouveauJour && (
              <div className="my-3 flex items-center gap-3 text-xs text-texte-doux" role="separator">
                <span className="h-px flex-1 bg-bordure" />
                {libelleJour(m.created_at)}
                <span className="h-px flex-1 bg-bordure" />
              </div>
            )}
            <motion.div
              initial={m.etat === "envoi" ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              className={cn("group relative flex gap-2 rounded-md px-1 hover:bg-fond/70", debutSerie ? "mt-3" : "mt-0.5")}
            >
              <div className="w-8 shrink-0">
                {debutSerie && (
                  <Avatar prenom={auteur.prenom} nom={auteur.nom} githubPseudo={auteur.github_pseudo} taille="sm" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                {debutSerie && (
                  <p className="text-sm">
                    <span className="font-medium">{auteur.prenom} {auteur.nom}</span>
                    <span className="ml-2 text-xs text-texte-doux">{heure(m.created_at)}</span>
                  </p>
                )}
                <CorpsMessage m={m} moi={moi} autre={autre} projets={projets} portes={portes} />

                {m.etat === "envoi" && <p className="text-xs text-texte-doux">Envoi…</p>}
                {m.etat === "erreur" && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-alerte">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden />
                    {m.erreur ?? "Non envoyé."}
                    <button type="button" onClick={() => onReessayer(m)} className="ml-1 inline-flex items-center gap-0.5 underline">
                      <RotateCw className="h-3 w-3" aria-hidden /> Réessayer
                    </button>
                  </p>
                )}

                {reactionsDuMessage.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {EMOJIS_REACTION.filter((e) => reactionsDuMessage.some((r) => r.emoji === e)).map((e) => {
                      const nb = reactionsDuMessage.filter((r) => r.emoji === e).length;
                      const mienne = reactionsDuMessage.some((r) => r.emoji === e && r.profil_id === moi.id);
                      return (
                        <button
                          key={e}
                          type="button"
                          onClick={() => onReagir(m.id, e, mienne)}
                          aria-pressed={mienne}
                          aria-label={`${e} ${nb}`}
                          className={cn(
                            "rounded-full border px-1.5 text-xs",
                            mienne ? "border-violet bg-violet-clair" : "border-bordure bg-white",
                          )}
                        >
                          {e} {nb}
                        </button>
                      );
                    })}
                  </div>
                )}

                {idVu === m.id && (
                  <div className="mt-1 flex justify-end" title={`Vu par ${autre.prenom}`}>
                    <Avatar prenom={autre.prenom} nom={autre.nom} githubPseudo={autre.github_pseudo} taille="xs" className="scale-75" />
                    <span className="sr-only">Vu par {autre.prenom}</span>
                  </div>
                )}
              </div>

              {/* Heure au survol pour les messages regroupés. */}
              {!debutSerie && (
                <span className="absolute left-1 top-0.5 hidden text-[10px] text-texte-doux group-hover:block">
                  {heure(m.created_at)}
                </span>
              )}

              {/* Barre d'actions au survol : réactions, supprimer, signaler. */}
              {!m.etat && !m.supprime && (
                <div className="absolute -top-3 right-1 hidden items-center gap-0.5 rounded-full border border-bordure bg-white px-1 shadow-sm group-focus-within:flex group-hover:flex">
                  {EMOJIS_REACTION.map((e) => {
                    const mienne = reactionsDuMessage.some((r) => r.emoji === e && r.profil_id === moi.id);
                    return (
                      <button
                        key={e}
                        type="button"
                        aria-label={`Réagir ${e}`}
                        onClick={() => onReagir(m.id, e, mienne)}
                        className="rounded-full px-0.5 text-base transition-transform hover:scale-125"
                      >
                        {e}
                      </button>
                    );
                  })}
                  <Menu
                    libelle="Options du message"
                    elements={m.auteur_id === moi.id ? [{ libelle: "Supprimer le message", action: () => onSupprimer(m.id), danger: true }] : []}
                    contenuSupplementaire={
                      m.auteur_id !== moi.id ? <BoutonSignaler cibleType="message" cibleId={m.id} /> : undefined
                    }
                  />
                </div>
              )}
            </motion.div>
          </Fragment>
        );
      })}

      <AnimatePresence>
        {quiEcrit && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-2 pl-10 text-xs italic text-texte-doux"
          >
            {quiEcrit} écrit…
          </motion.p>
        )}
      </AnimatePresence>
      <div ref={basRef} />
    </div>
  );
}

/** Contenu d'un message selon son type. */
function CorpsMessage({
  m,
  moi,
  autre,
  projets,
  portes,
}: {
  m: MessageAffiche;
  moi: Personne;
  autre: Personne;
  projets: Record<string, ProjetCarte>;
  portes: Record<string, PorteCarte>;
}) {
  const deMoi = m.auteur_id === moi.id;
  const prenomAuteur = deMoi ? "Vous" : autre.prenom;

  if (m.supprime) return <p className="text-sm italic text-texte-doux">Message supprimé</p>;

  if (m.type === "like") return <p className="text-3xl leading-tight" aria-label="J'aime">👍</p>;

  if (m.type === "post") {
    const projet = m.projet_id ? projets[m.projet_id] : null;
    return (
      <div className="mt-1 max-w-[320px]">
        <p className="mb-1 text-xs text-texte-doux">{deMoi ? "Vous avez envoyé un post" : `${prenomAuteur} a envoyé un post`}</p>
        {projet ? (
          <Link href={`/projet/${projet.id}`} className="block overflow-hidden rounded-[12px] border border-bordure bg-white hover:border-violet">
            <span className="block px-3 pt-2 text-sm font-medium">{projet.titre}</span>
            <span className="line-clamp-2 block px-3 pb-2 text-xs text-texte-doux">{projet.texte}</span>
            <span className="block px-2 pb-2">
              <CarteGithub url={projet.github_url} compacte />
            </span>
          </Link>
        ) : (
          <p className="rounded-[12px] border border-bordure px-3 py-2 text-xs text-texte-doux">Ce post n&apos;est plus disponible.</p>
        )}
      </div>
    );
  }

  if (m.type === "echange") {
    const porte = m.porte_id ? portes[m.porte_id] : null;
    return (
      <div className="mt-1 max-w-[340px] rounded-[12px] border border-vert/40 bg-vert-clair p-3">
        <p className="flex items-center gap-1.5 text-xs font-medium text-vert-texte">
          <CalendarClock className="h-4 w-4" aria-hidden />
          {deMoi ? "Vous proposez un échange" : `${prenomAuteur} vous propose un échange`}
        </p>
        <TexteAvecLiens texte={m.contenu} />
        {porte?.lien_rdv && (
          <a
            href={porte.lien_rdv}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-2 inline-flex items-center gap-1 rounded-full bg-vert-texte px-3 py-1 text-sm font-medium text-white hover:opacity-90"
          >
            Choisir un créneau
          </a>
        )}
      </div>
    );
  }

  if (m.type === "systeme") {
    return (
      <div className="mt-1 max-w-[340px] rounded-[12px] border border-corail/40 bg-corail-clair p-3">
        <p className="flex items-center gap-1.5 text-xs font-medium text-corail-texte">
          <Handshake className="h-4 w-4" aria-hidden />
          {deMoi ? `Vous avez recommandé ${autre.prenom}` : `${prenomAuteur} vous a recommandé`}
        </p>
        <TexteAvecLiens texte={m.contenu} />
        {!deMoi && (
          <Link href="/demandes" className="mt-2 inline-block text-sm font-medium text-corail-texte underline">
            Voir la demande
          </Link>
        )}
      </div>
    );
  }

  return <TexteAvecLiens texte={m.contenu} />;
}

/** Texte brut avec liens cliquables ; le premier lien GitHub s'affiche en carte façon terminal. */
function TexteAvecLiens({ texte }: { texte: string }) {
  const morceaux = texte.split(REGEX_LIEN);
  const lienGithub = (texte.match(REGEX_LIEN) ?? []).find((l) => REGEX_GITHUB.test(l.replace(/[.,;:!?)]+$/, "")));
  return (
    <>
      <p className="whitespace-pre-wrap break-words text-sm text-texte">
        {morceaux.map((morceau, i) =>
          i % 2 === 1 ? (
            <a
              key={i}
              href={morceau}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-violet-texte underline underline-offset-2"
            >
              {morceau}
            </a>
          ) : (
            <Fragment key={i}>{morceau}</Fragment>
          ),
        )}
      </p>
      {lienGithub && (
        <div className="mt-1 max-w-[320px]">
          <CarteGithub url={lienGithub.replace(/[.,;:!?)]+$/, "")} compacte />
        </div>
      )}
    </>
  );
}
