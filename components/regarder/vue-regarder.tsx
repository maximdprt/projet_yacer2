"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { animate, AnimatePresence, motion, useMotionValue, type MotionValue } from "framer-motion";
import { toast } from "sonner";
import { Heart, KeyRound, MessageCircle, Pause, Play, Plus, Send, Volume2, VolumeX, X } from "lucide-react";
import { chargerRegarder, type ContexteRegarder, type Voisins } from "@/lib/actions/regarder";
import { basculerAbonnement, basculerJaime } from "@/lib/actions/posts";
import { contexteVersParams } from "@/lib/regarder";
import { Avatar } from "@/components/avatar";
import { BadgeEleveVerifie, Etoile } from "@/components/badges";
import { PastilleGithub, PastilleSecteur } from "@/components/post/pastilles";
import { PanneauBas } from "@/components/panneau-bas";
import { ListeCommentaires } from "@/components/post/liste-commentaires";
import { DialogueRecommander } from "@/components/post/dialogue-recommander";
import { partagerLien } from "@/components/post/partager";
import { nombre, urlMedia } from "@/lib/format";
import type { Media, PostDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

type EtatPost = { jaime: boolean; nbJaime: number; nbCommentaires: number; recommande: boolean; nbRecos: number; abonne: boolean };

/**
 * Vue plein écran façon TikTok (section 5.3).
 * - Balayer vers le haut ou le bas : post suivant ou précédent (seuil 20 % ou geste rapide).
 *   Seuls 3 posts sont montés (précédent, actuel, suivant) ; la vidéo suivante est préchargée.
 * - Balayer à gauche ou à droite : images d'un carrousel (points en haut).
 *   Un seul gestionnaire de geste (« pan ») choisit l'axe dès les premiers pixels :
 *   vertical = changer de post, horizontal = changer d'image.
 * - Vidéo : lecture automatique en boucle, toucher = pause, double toucher = J'aime.
 * - Balayer vers le bas depuis le haut de l'écran (ou au premier post) ferme la vue.
 * - Ordinateur : fenêtre centrée, flèches haut/bas, Échap, molette.
 */
const REQUETE_MOINS_ANIMATIONS = "(prefers-reduced-motion: reduce)";
function abonnerMoinsAnimations(rappel: () => void) {
  const requete = window.matchMedia(REQUETE_MOINS_ANIMATIONS);
  requete.addEventListener("change", rappel);
  return () => requete.removeEventListener("change", rappel);
}

export function VueRegarder({
  initial,
  contexte,
  titre,
  moiId,
  nomsSecteurs,
  fenetre,
  fermerVers,
  indexImage = 0,
  lectureAuto = true,
}: {
  initial: Voisins;
  contexte: ContexteRegarder;
  titre: string;
  moiId: string | null;
  nomsSecteurs: Record<string, string>;
  /** true : ouverte par-dessus le fil (fermer = retour) ; false : ouverte par un lien direct. */
  fenetre: boolean;
  fermerVers: string;
  indexImage?: number;
  lectureAuto?: boolean;
}) {
  const router = useRouter();
  const [courant, setCourant] = useState<Voisins>(initial);
  const [etats, setEtats] = useState<Record<string, EtatPost>>({});
  const [son, setSon] = useState(false);
  const [commentaires, setCommentaires] = useState(false);
  const [reco, setReco] = useState(false);
  // Pas de lecture automatique si l'utilisateur a demandé moins d'animations.
  const moinsAnimations = useSyncExternalStore(abonnerMoinsAnimations, () => window.matchMedia(REQUETE_MOINS_ANIMATIONS).matches, () => false);
  const lectureAutoActive = lectureAuto && !moinsAnimations;
  const y = useMotionValue(0);
  const x = useMotionValue(0); // bande d'images du carrousel du post actif
  const [indexCarrousel, setIndexCarrousel] = useState(indexImage);
  const cadre = useRef<HTMLDivElement>(null);
  const departGeste = useRef(0);
  const axe = useRef<"x" | "y" | null>(null);
  const glisse = useRef(false);
  const enMouvement = useRef(false);
  const molette = useRef({ cumul: 0, bloque: false });

  const post = courant.post;

  // La page derrière ne défile pas.
  useEffect(() => {
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cadre.current?.focus();
    return () => {
      document.body.style.overflow = avant;
    };
  }, []);

  const etat = useCallback(
    (p: PostDetail): EtatPost =>
      etats[p.id] ?? { jaime: p.moi_jaime, nbJaime: p.nb_jaime, nbCommentaires: p.nb_commentaires, recommande: p.moi_recommande, nbRecos: p.nb_recos, abonne: p.moi_abonne },
    [etats],
  );
  const majEtat = (id: string, p: PostDetail, modif: Partial<EtatPost>) => setEtats((e) => ({ ...e, [id]: { ...etat(p), ...modif } }));

  const fermer = useCallback(() => {
    if (fenetre) router.back();
    else router.push(fermerVers);
  }, [fenetre, fermerVers, router]);

  const hauteur = () => cadre.current?.clientHeight ?? window.innerHeight;
  const largeur = () => cadre.current?.clientWidth ?? window.innerWidth;
  const nbImages = post && post.medias.length > 1 && post.medias[0].type === "image" ? post.medias.length : 1;

  // Changement de post : on revient à la première image.
  useEffect(() => {
    x.set(-indexCarrousel * largeur());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post?.id]);

  const aller = useCallback(
    async (sens: "suivant" | "precedent") => {
      const cible = sens === "suivant" ? courant.suivant : courant.precedent;
      if (enMouvement.current) return;
      if (!cible) {
        void animate(y, 0, { type: "spring", stiffness: 400, damping: 35 });
        return;
      }
      enMouvement.current = true;
      await animate(y, sens === "suivant" ? -hauteur() : hauteur(), { type: "spring", stiffness: 320, damping: 34, restDelta: 1 });
      // On décale tout d'un cran tout de suite, puis on charge le nouveau voisin.
      setCourant(sens === "suivant" ? { precedent: courant.post, post: cible, suivant: null } : { precedent: null, post: cible, suivant: courant.post });
      setIndexCarrousel(0);
      x.set(0);
      y.set(0);
      enMouvement.current = false;
      window.history.replaceState(null, "", `/regarder/${cible.id}?${contexteVersParams(contexte)}`);
      const v = await chargerRegarder(cible.id, contexte);
      setCourant((c) => (c.post?.id === cible.id ? { post: c.post, precedent: v.precedent, suivant: v.suivant } : c));
    },
    [contexte, courant, x, y],
  );

  // Clavier et molette (ordinateur)
  useEffect(() => {
    function touche(e: KeyboardEvent) {
      if (commentaires || reco) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        void aller("suivant");
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        void aller("precedent");
      }
      else if (e.key === "Escape") fermer();
    }
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [aller, fermer, commentaires, reco]);

  function surMolette(e: React.WheelEvent) {
    if (commentaires || reco || molette.current.bloque) return;
    molette.current.cumul += e.deltaY;
    if (Math.abs(molette.current.cumul) > 60) {
      void aller(molette.current.cumul > 0 ? "suivant" : "precedent");
      molette.current = { cumul: 0, bloque: true };
      setTimeout(() => (molette.current.bloque = false), 650);
    }
  }

  function aimer(p: PostDetail, forcer?: boolean) {
    if (!moiId) return router.push("/connexion");
    const e = etat(p);
    const suivant = forcer ?? !e.jaime;
    if (suivant === e.jaime) return;
    majEtat(p.id, p, { jaime: suivant, nbJaime: e.nbJaime + (suivant ? 1 : -1) });
    void basculerJaime(p.id, suivant).then((r) => {
      if (!r.ok) {
        majEtat(p.id, p, { jaime: e.jaime, nbJaime: e.nbJaime });
        toast.error(r.erreur);
      }
    });
  }

  function suivre(p: PostDetail) {
    if (!moiId) return router.push("/connexion");
    majEtat(p.id, p, { abonne: true });
    void basculerAbonnement(p.auteur_id, true).then((r) => !r.ok && (majEtat(p.id, p, { abonne: false }), toast.error(r.erreur)));
  }

  if (!post) {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-noir text-white" role="dialog" aria-modal>
        <p>Ce post n&apos;existe plus.</p>
        <button type="button" onClick={fermer} className="h-11 rounded-full bg-white px-5 font-semibold text-noir">
          Fermer
        </button>
      </div>
    );
  }

  const e = etat(post);
  const colonne = (
    <ColonneActions
      post={post}
      etat={e}
      moiId={moiId}
      onAimer={() => aimer(post)}
      onSuivre={() => suivre(post)}
      onCommenter={() => setCommentaires(true)}
      onRecommander={() => (moiId ? setReco(true) : router.push("/connexion"))}
      onPartager={() => partagerLien(`/regarder/${post.id}`, `Projet de ${post.auteur.prenom}`)}
    />
  );

  return (
    <div
      className="fixed inset-0 z-[60] bg-noir text-white lg:flex lg:items-center lg:justify-center lg:bg-black/92"
      role="dialog"
      aria-modal
      aria-label={`Vue plein écran : ${titre}`}
      onWheel={surMolette}
    >
      {/* En haut : fermer et nom du contexte */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-16 items-center gap-2 bg-gradient-to-b from-black/60 to-transparent px-2 pt-[env(safe-area-inset-top)] lg:bg-none lg:px-5">
        <button type="button" onClick={fermer} aria-label="Fermer" className="pointer-events-auto flex size-11 items-center justify-center rounded-full hover:bg-white/10">
          <X className="size-6" aria-hidden />
        </button>
        <p className="truncate text-[15px] font-semibold">{titre}</p>
      </div>

      {/* Cadre : écran entier sur téléphone, fenêtre 9:16 sur ordinateur */}
      <div className="relative h-full w-full lg:flex lg:h-auto lg:w-auto lg:items-end lg:gap-5">
        <div
          ref={cadre}
          tabIndex={-1}
          className="relative h-full w-full overflow-hidden outline-none lg:h-[min(92dvh,880px)] lg:w-auto lg:rounded-2xl lg:aspect-[9/16]"
        >
          <motion.div
            className="absolute inset-0 touch-none"
            style={{ y }}
            onPointerDown={(e) => {
              departGeste.current = e.clientY - (cadre.current?.getBoundingClientRect().top ?? 0);
            }}
            onPanStart={() => {
              if (commentaires || reco) return;
              glisse.current = true;
              axe.current = null;
            }}
            onPan={(_, info) => {
              if (commentaires || reco) return;
              if (!axe.current && (Math.abs(info.offset.x) > 8 || Math.abs(info.offset.y) > 8)) {
                axe.current = Math.abs(info.offset.x) > Math.abs(info.offset.y) ? "x" : "y";
              }
              if (axe.current === "y") y.set(info.offset.y);
              else if (axe.current === "x" && nbImages > 1) {
                // Résistance aux deux extrémités du carrousel
                const auBord = (indexCarrousel === 0 && info.offset.x > 0) || (indexCarrousel === nbImages - 1 && info.offset.x < 0);
                x.set(-indexCarrousel * largeur() + info.offset.x * (auBord ? 0.3 : 1));
              }
            }}
            onPanEnd={(_, info) => {
              setTimeout(() => (glisse.current = false), 60);
              if (commentaires || reco) return;
              if (axe.current === "x") {
                let i = indexCarrousel;
                if ((info.offset.x < -largeur() * 0.2 || info.velocity.x < -500) && i < nbImages - 1) i += 1;
                else if ((info.offset.x > largeur() * 0.2 || info.velocity.x > 500) && i > 0) i -= 1;
                setIndexCarrousel(i);
                void animate(x, -i * largeur(), { type: "spring", stiffness: 380, damping: 38 });
                return;
              }
              if (axe.current !== "y") return;
              const seuil = hauteur() * 0.2;
              if (info.offset.y < -seuil || info.velocity.y < -600) void aller("suivant");
              else if (info.offset.y > seuil || info.velocity.y > 600) {
                // Vers le bas depuis le haut de l'écran, ou au premier post : on ferme.
                if (departGeste.current < 140 || !courant.precedent) fermer();
                else void aller("precedent");
              } else void animate(y, 0, { type: "spring", stiffness: 400, damping: 35 });
            }}
          >
            {courant.precedent && (
              <Diapo key={courant.precedent.id} post={courant.precedent} decalage={-1} actif={false} son={son} lectureAuto={false} nomsSecteurs={nomsSecteurs} glisse={glisse} />
            )}
            <Diapo
              key={post.id}
              post={post}
              decalage={0}
              actif
              son={son}
              onSon={setSon}
              lectureAuto={lectureAutoActive}
              nomsSecteurs={nomsSecteurs}
              glisse={glisse}
              carrousel={{ x, index: indexCarrousel }}
              onDoubleToucher={() => aimer(post, true)}
              colonneMobile={colonne}
            />
            {courant.suivant && (
              <Diapo key={courant.suivant.id} post={courant.suivant} decalage={1} actif={false} son={son} lectureAuto={false} nomsSecteurs={nomsSecteurs} glisse={glisse} precharger />
            )}
          </motion.div>
        </div>
        {/* Ordinateur : actions à droite de la fenêtre */}
        <div className="hidden pb-6 lg:block">{colonne}</div>
      </div>

      <PanneauBas ouvert={commentaires} onOuvertChange={setCommentaires} titre={`${e.nbCommentaires} commentaire${e.nbCommentaires > 1 ? "s" : ""}`} hauteur="70">
        <ListeCommentaires postId={post.id} moiId={moiId} onNombre={(d) => majEtat(post.id, post, { nbCommentaires: etat(post).nbCommentaires + d })} />
      </PanneauBas>
      <DialogueRecommander
        ouvert={reco}
        onOuvertChange={setReco}
        cible={{ id: post.auteur_id, prenom: post.auteur.prenom }}
        postId={post.id}
        dejaRecommande={e.recommande}
        onChange={(r) => majEtat(post.id, post, { recommande: r, nbRecos: e.nbRecos + (r ? 1 : -1) })}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Une diapositive : le média en plein écran et les informations en bas à gauche.
// ---------------------------------------------------------------------------
function Diapo({
  post,
  decalage,
  actif,
  son,
  onSon,
  lectureAuto,
  nomsSecteurs,
  glisse,
  carrousel,
  onDoubleToucher,
  colonneMobile,
  precharger = false,
}: {
  post: PostDetail;
  decalage: -1 | 0 | 1;
  actif: boolean;
  son: boolean;
  onSon?: (s: boolean) => void;
  lectureAuto: boolean;
  nomsSecteurs: Record<string, string>;
  glisse: React.RefObject<boolean>;
  carrousel?: { x: MotionValue<number>; index: number };
  onDoubleToucher?: () => void;
  colonneMobile?: React.ReactNode;
  precharger?: boolean;
}) {
  const [texteOuvert, setTexteOuvert] = useState(false);
  const [coeurs, setCoeurs] = useState<{ id: number; x: number; y: number }[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const [enPause, setEnPause] = useState(!lectureAuto);
  const [temps, setTemps] = useState({ courant: 0, duree: 0 });
  const dernierToucher = useRef(0);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const media: Media | undefined = post.medias[0];
  const estVideo = media?.type === "video";

  // Seule la vidéo de la diapositive active joue.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (actif && lectureAuto) {
      v.currentTime = 0;
      void v.play().then(() => setEnPause(false)).catch(() => setEnPause(true));
    } else {
      v.pause();
    }
  }, [actif, lectureAuto]);

  function toucher(e: React.MouseEvent) {
    if (glisse.current || !actif) return;
    const maintenant = Date.now();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (maintenant - dernierToucher.current < 280) {
      // Double toucher : J'aime, avec un cœur qui apparaît sous le doigt.
      if (minuteur.current) clearTimeout(minuteur.current);
      dernierToucher.current = 0;
      const id = maintenant;
      setCoeurs((c) => [...c, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
      setTimeout(() => setCoeurs((c) => c.filter((x) => x.id !== id)), 900);
      onDoubleToucher?.();
      return;
    }
    dernierToucher.current = maintenant;
    minuteur.current = setTimeout(() => {
      // Toucher simple : pause ou lecture de la vidéo.
      const v = video.current;
      if (!v) return;
      if (v.paused) void v.play().then(() => setEnPause(false));
      else {
        v.pause();
        setEnPause(true);
      }
    }, 280);
  }

  const vertical = media && media.hauteur && media.largeur ? media.hauteur > media.largeur : false;

  return (
    <section
      className="absolute inset-0"
      style={{ transform: `translateY(${decalage * 100}%)` }}
      aria-hidden={!actif}
      aria-label={actif ? `Post de ${post.auteur.prenom} ${post.auteur.nom}` : undefined}
    >
      {/* Média */}
      <div className="absolute inset-0 bg-noir" onClick={toucher} data-testid={actif ? "media-actif" : undefined}>
        {!media ? (
          <div className="flex size-full items-center justify-center p-10 text-center text-[20px] font-semibold leading-snug">{post.texte.slice(0, 220)}</div>
        ) : estVideo ? (
          <video
            ref={video}
            src={urlMedia(media.chemin)!}
            poster={urlMedia(media.couverture) ?? undefined}
            muted={!son}
            loop
            playsInline
            preload={actif || precharger ? "auto" : "metadata"}
            onTimeUpdate={(e) => actif && setTemps({ courant: e.currentTarget.currentTime, duree: e.currentTarget.duration || 0 })}
            className={cn("size-full", vertical ? "object-cover" : "object-contain")}
          />
        ) : post.medias.length > 1 ? (
          <CarrouselPleinEcran medias={post.medias} x={carrousel?.x} index={carrousel?.index ?? 0} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urlMedia(media.chemin)!} alt="" className="size-full object-contain" draggable={false} />
        )}
        <AnimatePresence>
          {coeurs.map((c) => (
            <motion.span
              key={c.id}
              className="pointer-events-none absolute"
              style={{ left: c.x - 48, top: c.y - 48 }}
              initial={{ scale: 0.3, opacity: 0, rotate: -12 }}
              animate={{ scale: 1.15, opacity: 1, rotate: 0 }}
              exit={{ scale: 1.6, opacity: 0, y: -60 }}
              transition={{ type: "spring", stiffness: 380, damping: 18 }}
              data-testid="coeur"
            >
              <Heart className="size-24 fill-white text-white drop-shadow-lg" aria-hidden />
            </motion.span>
          ))}
        </AnimatePresence>
        {estVideo && actif && enPause && (
          <span className="pointer-events-none absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45">
            <Play className="ml-1 size-9 fill-white" aria-hidden />
          </span>
        )}
      </div>

      {actif && (
        <>
          {/* Bas : dégradé, informations à gauche, actions à droite (téléphone) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-[76px] px-4 pb-[max(22px,env(safe-area-inset-bottom))] lg:right-0">
            <Link href={`/in/${post.auteur.pseudo}`} className="inline-flex items-center gap-2 font-mono text-[15px] font-medium">
              @{post.auteur.pseudo}
              {post.auteur.etoile && <Etoile />}
            </Link>
            {post.auteur.eleve_verifie && (
              <div className="mt-1.5">
                <BadgeEleveVerifie sombre />
              </div>
            )}
            <button type="button" onClick={() => setTexteOuvert((o) => !o)} className="mt-2 block w-full text-left">
              <p className={cn("whitespace-pre-line text-[14px] leading-snug text-white/95", !texteOuvert && "line-clamp-2")}>{post.texte}</p>
            </button>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {post.secteur && <PastilleSecteur nom={nomsSecteurs[post.secteur] ?? post.secteur} sombre />}
              {post.github_url && <PastilleGithub url={post.github_url} sombre />}
            </div>
            {estVideo && temps.duree > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const v = video.current;
                    if (!v) return;
                    if (v.paused) void v.play().then(() => setEnPause(false));
                    else {
                      v.pause();
                      setEnPause(true);
                    }
                  }}
                  aria-label={enPause ? "Lecture" : "Pause"}
                  className="flex size-8 shrink-0 items-center justify-center"
                >
                  {enPause ? <Play className="size-4 fill-white" aria-hidden /> : <Pause className="size-4 fill-white" aria-hidden />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={temps.duree}
                  step={0.1}
                  value={temps.courant}
                  onChange={(e) => {
                    if (video.current) video.current.currentTime = Number(e.target.value);
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label="Position dans la vidéo"
                  className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/30 accent-white [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                  style={{ background: `linear-gradient(to right, #fff ${(temps.courant / temps.duree) * 100}%, rgba(255,255,255,.3) 0)` }}
                />
                <button
                  type="button"
                  onClick={() => onSon?.(!son)}
                  aria-label={son ? "Couper le son" : "Activer le son"}
                  className="flex size-8 shrink-0 items-center justify-center"
                >
                  {son ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
                </button>
              </div>
            )}
          </div>
          <div className="absolute bottom-0 right-0 pb-[max(22px,env(safe-area-inset-bottom))] pr-2 lg:hidden">{colonneMobile}</div>
        </>
      )}
    </section>
  );
}

/** Bande d'images déplacée par le geste horizontal, avec des points en haut de l'écran. */
function CarrouselPleinEcran({ medias, x, index }: { medias: Media[]; x?: MotionValue<number>; index: number }) {
  return (
    <>
      <div className="size-full overflow-hidden" data-testid="carrousel">
        <motion.div className="flex h-full" style={{ x }}>
          {medias.map((m) => (
            <div key={m.id} className="h-full w-full shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlMedia(m.chemin)!} alt="" className="size-full object-contain" draggable={false} />
            </div>
          ))}
        </motion.div>
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 top-[calc(64px+env(safe-area-inset-top))] flex justify-center gap-1.5"
        aria-label={`Image ${index + 1} sur ${medias.length}`}
        data-testid="points-carrousel"
        data-index={index}
      >
        {medias.map((m, i) => (
          <span key={m.id} className={cn("h-1 rounded-full transition-all", i === index ? "w-5 bg-white" : "w-1.5 bg-white/50")} />
        ))}
      </div>
    </>
  );
}

/** Colonne d'actions : avatar (+ S'abonner), J'aime, Commenter, Recommander, Partager. */
function ColonneActions({
  post,
  etat,
  moiId,
  onAimer,
  onSuivre,
  onCommenter,
  onRecommander,
  onPartager,
}: {
  post: PostDetail;
  etat: EtatPost;
  moiId: string | null;
  onAimer: () => void;
  onSuivre: () => void;
  onCommenter: () => void;
  onRecommander: () => void;
  onPartager: () => void;
}) {
  const estMoi = moiId === post.auteur_id;
  const bouton = "flex flex-col items-center gap-1 text-[12px] font-semibold";
  const rond = "flex size-12 items-center justify-center rounded-full bg-black/30 backdrop-blur lg:bg-white/10";
  return (
    <div className="flex w-[68px] flex-col items-center gap-4">
      <div className="relative mb-2">
        <Link href={`/in/${post.auteur.pseudo}`} aria-label={`Profil de ${post.auteur.prenom} ${post.auteur.nom}`}>
          <Avatar profil={post.auteur} taille={50} className="rounded-full ring-2 ring-white" />
        </Link>
        {!estMoi && !etat.abonne && (
          <button
            type="button"
            onClick={onSuivre}
            aria-label={`S'abonner à ${post.auteur.prenom}`}
            className="absolute -bottom-2.5 left-1/2 flex h-6 -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full bg-white px-2 text-[10.5px] font-semibold text-noir"
          >
            <Plus className="size-3" strokeWidth={3} aria-hidden /> S&apos;abonner
          </button>
        )}
      </div>
      <button type="button" onClick={onAimer} aria-pressed={etat.jaime} aria-label="J'aime" className={bouton}>
        <span className={rond}>
          <Heart className={cn("size-7", etat.jaime && "fill-white")} aria-hidden />
        </span>
        <span data-testid="compteur-jaime">{nombre(etat.nbJaime)}</span>
      </button>
      <button type="button" onClick={onCommenter} aria-label="Commenter" className={bouton}>
        <span className={rond}>
          <MessageCircle className="size-7" aria-hidden />
        </span>
        {nombre(etat.nbCommentaires)}
      </button>
      <button type="button" onClick={onRecommander} disabled={estMoi} aria-pressed={etat.recommande} aria-label="Recommander" className={cn(bouton, "disabled:opacity-40")}>
        <span className={cn(rond, etat.recommande && "bg-accent lg:bg-accent")}>
          <KeyRound className={cn("size-7", etat.recommande ? "text-accent-foreground" : "text-accent")} aria-hidden />
        </span>
        {nombre(etat.nbRecos)}
      </button>
      <button type="button" onClick={onPartager} aria-label="Partager" className={bouton}>
        <span className={rond}>
          <Send className="size-6" aria-hidden />
        </span>
        Partager
      </button>
    </div>
  );
}
