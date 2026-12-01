"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  BookmarkCheck,
  DoorOpen,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Repeat2,
  Send,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { BoutonLike, styleAction } from "@/components/post/bouton-like";
import { BoutonSignaler } from "@/components/signaler";
import { DialogueEnvoyerPost } from "@/components/messagerie/envoyer-post";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Textarea, RappelSensible } from "@/components/ui/champs";
import { enregistrer, republier, retirerEnregistrement, retirerRepublication, supprimerProjet } from "@/lib/actions/projets";
import { cn } from "@/lib/utils";

/** Texte du post avec « … voir plus » au-delà de quelques lignes. Texte brut uniquement. */
export function TexteDepliable({ texte, limite = 280 }: { texte: string; limite?: number }) {
  const [deplie, setDeplie] = useState(false);
  const long = texte.length > limite;
  const affiche = !long || deplie ? texte : texte.slice(0, limite).trimEnd();
  return (
    <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-texte">
      {affiche}
      {long && !deplie && "… "}
      {long && (
        <button
          type="button"
          onClick={() => setDeplie(!deplie)}
          className="font-medium text-texte-doux hover:text-violet-texte hover:underline"
          aria-expanded={deplie}
        >
          {deplie ? " voir moins" : "voir plus"}
        </button>
      )}
    </div>
  );
}

/**
 * Menu « … » d'un post : Enregistrer, Copier le lien, Signaler,
 * et pour l'auteur : Modifier, Supprimer.
 */
export function MenuPost({
  projetId,
  enregistre,
  connecte,
  estAuteur,
}: {
  projetId: string;
  enregistre: boolean;
  connecte: boolean;
  estAuteur: boolean;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [signalement, setSignalement] = useState(false);
  const [estEnregistre, setEstEnregistre] = useState(enregistre);
  const [, demarrer] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  // Fermeture au clic extérieur et à la touche Échap.
  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOuvert(false);
    };
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    document.addEventListener("mousedown", clic);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("mousedown", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  const element = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-fond";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label="Plus d'actions sur ce post"
        className="rounded-full p-1.5 text-texte-doux hover:bg-fond"
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden />
      </button>
      <AnimatePresence>
        {ouvert && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 z-20 mt-1 w-64 rounded-[12px] border border-bordure bg-white p-1 shadow-lg"
          >
            {connecte && (
              <button
                type="button"
                role="menuitem"
                className={element}
                onClick={() =>
                  demarrer(async () => {
                    const voulu = !estEnregistre;
                    setEstEnregistre(voulu);
                    const r = voulu ? await enregistrer(projetId) : await retirerEnregistrement(projetId);
                    if (!r.ok) setEstEnregistre(!voulu);
                    toast(r.ok ? (r.message ?? "C'est fait.") : r.erreur, r.ok ? "succes" : "erreur");
                    setOuvert(false);
                  })
                }
              >
                {estEnregistre ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}
                {estEnregistre ? "Retirer des enregistrés" : "Enregistrer"}
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              className={element}
              onClick={async () => {
                const url = `${window.location.origin}/projet/${projetId}`;
                try {
                  await navigator.clipboard.writeText(url);
                  toast("Lien copié dans le presse-papiers.");
                } catch {
                  toast("Copie impossible : " + url, "info");
                }
                setOuvert(false);
              }}
            >
              <Link2 className="h-4 w-4" aria-hidden />
              Copier le lien
            </button>
            {estAuteur && (
              <>
                <Link role="menuitem" href={`/projet/${projetId}?modifier=1`} className={element}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Modifier le post
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  className={cn(element, "text-rose-texte")}
                  onClick={() => {
                    if (!window.confirm("Supprimer définitivement ce post, ses commentaires et ses likes ?")) return;
                    demarrer(async () => {
                      const r = await supprimerProjet(projetId);
                      toast(r.ok ? "Post supprimé." : r.erreur, r.ok ? "succes" : "erreur");
                      if (r.ok) router.push("/fil");
                    });
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Supprimer le post
                </button>
              </>
            )}
            {connecte && !estAuteur && (
              <div className="border-t border-bordure pt-1">
                {signalement ? (
                  <BoutonSignaler cibleType="projet" cibleId={projetId} className="px-2 pb-2" />
                ) : (
                  <button type="button" role="menuitem" className={element} onClick={() => setSignalement(true)}>
                    Signaler ce post
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Ligne de compteurs (« 12 · 4 commentaires · 2 republications ») et barre d'actions :
 * J'aime, Commenter, Republier, Envoyer, et Recommander si autorisé.
 */
export function ActionsPost({
  projetId,
  nbLikes,
  nbCommentaires,
  nbRepublications,
  aime,
  republie,
  connecte,
  peutRecommander,
}: {
  projetId: string;
  nbLikes: number;
  nbCommentaires: number;
  nbRepublications: number;
  aime: boolean;
  republie: boolean;
  connecte: boolean;
  peutRecommander: boolean;
}) {
  const [likes, setLikes] = useState(nbLikes);
  const [republications, setRepublications] = useState(nbRepublications);
  const [estRepublie, setEstRepublie] = useState(republie);
  const [menuRepublier, setMenuRepublier] = useState(false);
  const [avecCommentaire, setAvecCommentaire] = useState(false);
  const [commentaire, setCommentaire] = useState("");
  const [envoyer, setEnvoyer] = useState(false);
  const [enCours, demarrer] = useTransition();
  const toast = useToast();

  const faireRepublier = (texte?: string) =>
    demarrer(async () => {
      const r = estRepublie ? await retirerRepublication(projetId) : await republier(projetId, texte);
      if (r.ok) {
        setRepublications((n) => n + (estRepublie ? -1 : 1));
        setEstRepublie(!estRepublie);
      }
      toast(r.ok ? (r.message ?? "C'est fait.") : r.erreur, r.ok ? "succes" : "erreur");
      setMenuRepublier(false);
      setAvecCommentaire(false);
      setCommentaire("");
    });

  const compteurs = [
    nbCommentaires > 0 ? `${nbCommentaires} commentaire${nbCommentaires > 1 ? "s" : ""}` : null,
    republications > 0 ? `${republications} republication${republications > 1 ? "s" : ""}` : null,
  ].filter(Boolean);

  return (
    <>
      {(likes > 0 || compteurs.length > 0) && (
        <div className="mx-4 flex items-center gap-1 border-b border-bordure py-2 text-xs text-texte-doux">
          {likes > 0 && (
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-violet">
                <ThumbsUp className="h-2.5 w-2.5 fill-white text-white" aria-hidden />
              </span>
              {likes}
            </span>
          )}
          {compteurs.length > 0 && (
            <Link href={`/projet/${projetId}#commentaires`} className="ml-auto hover:text-violet-texte hover:underline">
              {compteurs.join(" · ")}
            </Link>
          )}
        </div>
      )}

      <div className="flex flex-wrap px-2 py-1">
        <BoutonLike
          projetId={projetId}
          aime={aime}
          nbLikes={nbLikes}
          connecte={connecte}
          onChange={(_a, nb) => setLikes(nb)}
        />
        <Link href={`/projet/${projetId}#commentaires`} className={styleAction}>
          <MessageCircle className="h-5 w-5" aria-hidden />
          Commenter
        </Link>

        <div className="relative flex flex-1">
          {connecte ? (
            <button
              type="button"
              className={cn(styleAction, estRepublie && "text-vert-texte")}
              aria-haspopup="menu"
              aria-expanded={menuRepublier}
              onClick={() => setMenuRepublier(!menuRepublier)}
            >
              <Repeat2 className="h-5 w-5" aria-hidden />
              Republier
            </button>
          ) : (
            <Link href="/connexion" className={styleAction}>
              <Repeat2 className="h-5 w-5" aria-hidden />
              Republier
            </Link>
          )}
          <AnimatePresence>
            {menuRepublier && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="absolute bottom-full left-0 z-20 mb-1 w-72 rounded-[12px] border border-bordure bg-white p-2 shadow-lg"
              >
                {estRepublie ? (
                  <button type="button" role="menuitem" disabled={enCours} onClick={() => faireRepublier()} className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-fond">
                    Retirer ma republication
                  </button>
                ) : avecCommentaire ? (
                  <div className="space-y-2 p-1">
                    <label htmlFor={`repub-${projetId}`} className="text-sm font-medium">Ton commentaire</label>
                    <Textarea
                      id={`repub-${projetId}`}
                      value={commentaire}
                      onChange={(e) => setCommentaire(e.target.value)}
                      maxLength={1000}
                      className="min-h-20"
                      placeholder="Pourquoi ce projet vaut le détour ?"
                    />
                    <RappelSensible />
                    <Button taille="sm" disabled={enCours} onClick={() => faireRepublier(commentaire)}>
                      Republier
                    </Button>
                  </div>
                ) : (
                  <>
                    <button type="button" role="menuitem" disabled={enCours} onClick={() => setAvecCommentaire(true)} className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-fond">
                      <span className="block font-medium">Republier avec ton avis</span>
                      <span className="text-xs text-texte-doux">Ajoute un commentaire au-dessus du post</span>
                    </button>
                    <button type="button" role="menuitem" disabled={enCours} onClick={() => faireRepublier()} className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-fond">
                      <span className="block font-medium">Republier</span>
                      <span className="text-xs text-texte-doux">Partage instantanément dans le fil de tes abonnés</span>
                    </button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {connecte ? (
          <button type="button" className={styleAction} onClick={() => setEnvoyer(true)}>
            <Send className="h-5 w-5" aria-hidden />
            Envoyer
          </button>
        ) : (
          <Link href="/connexion" className={styleAction}>
            <Send className="h-5 w-5" aria-hidden />
            Envoyer
          </Link>
        )}

        {peutRecommander && (
          <Link href={`/projet/${projetId}#porte`} className={cn(styleAction, "text-corail-texte hover:bg-corail-clair")}>
            <DoorOpen className="h-5 w-5" aria-hidden />
            Recommander
          </Link>
        )}
      </div>

      {connecte && <DialogueEnvoyerPost projetId={projetId} ouvert={envoyer} onFermer={() => setEnvoyer(false)} />}
    </>
  );
}
