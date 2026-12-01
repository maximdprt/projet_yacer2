"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Flag, Heart, KeyRound, Link2, MessageCircle, MoreHorizontal, Send, Trash2, Users } from "lucide-react";
import { basculerJaime, supprimerPost } from "@/lib/actions/posts";
import { Avatar } from "@/components/avatar";
import { NomAvecBadges } from "@/components/badges";
import { BoutonSuivre } from "@/components/post/bouton-suivre";
import { TexteRepliable } from "@/components/post/texte-repliable";
import { MediaPost } from "@/components/post/media-post";
import { PastilleGithub, PastilleSecteur } from "@/components/post/pastilles";
import { CarteGithub } from "@/components/post/carte-github";
import { DialogueRecommander } from "@/components/post/dialogue-recommander";
import { DialogueSignaler } from "@/components/post/dialogue-signaler";
import { ListeCommentaires } from "@/components/post/liste-commentaires";
import { PanneauBas } from "@/components/panneau-bas";
import { partagerLien } from "@/components/post/partager";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ilYA } from "@/lib/format";
import type { PostDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Un post, structuré comme sur LinkedIn (section 5.2) :
 * 1. auteur et « S'abonner » ; 2. texte coupé à 3 lignes ; 3. grand média ;
 * 4. secteur et lien GitHub ; 5. compteurs ; 6. J'aime, Commenter, Recommander, Partager.
 */
export function CartePost({
  post,
  moiId,
  nomsSecteurs,
  contexte,
  lectureAuto = true,
}: {
  post: PostDetail;
  moiId: string | null;
  nomsSecteurs: Record<string, string>;
  /** Paramètres de l'adresse /regarder (depuis=fil&onglet=…) pour garder l'ordre du fil. */
  contexte: string;
  lectureAuto?: boolean;
}) {
  const router = useRouter();
  const [jaime, setJaime] = useState(post.moi_jaime);
  const [nbJaime, setNbJaime] = useState(post.nb_jaime);
  const [nbCommentaires, setNbCommentaires] = useState(post.nb_commentaires);
  const [recommande, setRecommande] = useState(post.moi_recommande);
  const [nbRecos, setNbRecos] = useState(post.nb_recos);
  const [commentairesOuverts, setCommentairesOuverts] = useState(false);
  const [recoOuverte, setRecoOuverte] = useState(false);
  const [signalementOuvert, setSignalementOuvert] = useState(false);
  const [supprime, setSupprime] = useState(false);
  const [, demarrer] = useTransition();
  const a = post.auteur;
  const estMoi = moiId === post.auteur_id;

  if (supprime) return null;

  const ligneAuteur = [
    a.statut === "etudiant" ? (a.titre?.startsWith("Étudiante") ? "Étudiante" : "Étudiant") : a.entreprise_nom ? `Recruteur · ${a.entreprise_nom}` : a.titre,
    a.statut === "etudiant" ? a.ecole_nom : null,
    a.commune_nom,
  ]
    .filter(Boolean)
    .join(" · ");

  function aimer() {
    if (!moiId) return router.push("/connexion");
    const suivant = !jaime;
    setJaime(suivant);
    setNbJaime((n) => n + (suivant ? 1 : -1));
    demarrer(async () => {
      const r = await basculerJaime(post.id, suivant);
      if (!r.ok) {
        setJaime(!suivant);
        setNbJaime((n) => n + (suivant ? -1 : 1));
        toast.error(r.erreur);
      }
    });
  }

  function ouvrir(index: number) {
    router.push(`/regarder/${post.id}?${contexte}${index ? `&i=${index}` : ""}`, { scroll: false });
  }

  return (
    <article className="border-b border-border bg-white px-4 pb-2 pt-4 md:rounded-xl md:border" aria-label={`Post de ${a.prenom} ${a.nom}`}>
      {/* 1. Auteur */}
      <header className="flex items-start gap-3">
        <Link href={`/in/${a.pseudo}`} className="shrink-0">
          <Avatar profil={a} taille={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/in/${a.pseudo}`} className="block text-[14.5px] font-semibold leading-tight text-noir hover:underline">
            <NomAvecBadges prenom={a.prenom} nom={a.nom} verifie={a.eleve_verifie} etoile={a.etoile} />
          </Link>
          <p className="mt-0.5 truncate text-[12.5px] text-gris-500">
            {ligneAuteur}
            {ligneAuteur && " · "}
            <time dateTime={post.created_at}>{ilYA(post.created_at)}</time>
            {post.visibilite === "abonnes" && <Users className="ml-1 inline size-3" aria-label="Abonnés seulement" />}
          </p>
        </div>
        {!estMoi && moiId && !post.moi_abonne && <BoutonSuivre cibleId={a.id} abonne={false} compact />}
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Plus d'actions" className="-mr-2 -mt-1 flex size-9 items-center justify-center rounded-full text-gris-500 hover:bg-gris-100">
            <MoreHorizontal className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => partagerLien(`/regarder/${post.id}`, `Projet de ${a.prenom}`)}>
              <Link2 className="size-4" aria-hidden /> Copier le lien
            </DropdownMenuItem>
            {estMoi ? (
              <DropdownMenuItem
                onClick={() =>
                  demarrer(async () => {
                    const r = await supprimerPost(post.id);
                    if (!r.ok) return void toast.error(r.erreur);
                    setSupprime(true);
                    toast("Post supprimé");
                  })
                }
              >
                <Trash2 className="size-4" aria-hidden /> Supprimer le post
              </DropdownMenuItem>
            ) : (
              moiId && (
                <DropdownMenuItem onClick={() => setSignalementOuvert(true)}>
                  <Flag className="size-4" aria-hidden /> Signaler
                </DropdownMenuItem>
              )
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* 2. Texte */}
      <TexteRepliable texte={post.texte} className="mt-3 text-noir" />
      {post.hashtags.length > 0 && (
        <p className="mt-1 text-[13.5px] font-medium text-gris-600">{post.hashtags.map((h) => `#${h}`).join(" ")}</p>
      )}

      {/* 3. Média */}
      <MediaPost medias={post.medias} onOuvrir={ouvrir} lectureAuto={lectureAuto} />
      {/* Projet sans média : la carte du dépôt GitHub façon terminal prend sa place. */}
      {!post.medias.length && post.github_url && <CarteGithub url={post.github_url} />}

      {/* 4. Secteur et GitHub */}
      {(post.secteur || (post.github_url && post.medias.length > 0)) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {post.secteur && <PastilleSecteur nom={nomsSecteurs[post.secteur] ?? post.secteur} />}
          {post.github_url && post.medias.length > 0 && <PastilleGithub url={post.github_url} />}
        </div>
      )}

      {/* 5. Compteurs */}
      <p className="mt-3 text-[12.5px] text-gris-500">
        {nbJaime} j&apos;aime · {nbCommentaires} commentaire{nbCommentaires > 1 ? "s" : ""} · {nbRecos} recommandation{nbRecos > 1 ? "s" : ""}
      </p>

      {/* 6. Actions */}
      <div className="mt-1 grid grid-cols-4 border-t border-border pt-1">
        <BoutonAction onClick={aimer} actif={jaime} libelle="J'aime" icone={<Heart className={cn("size-[19px]", jaime && "fill-noir")} aria-hidden />} />
        <BoutonAction onClick={() => setCommentairesOuverts(true)} libelle="Commenter" icone={<MessageCircle className="size-[19px]" aria-hidden />} />
        <BoutonAction
          onClick={() => (moiId ? setRecoOuverte(true) : router.push("/connexion"))}
          actif={recommande}
          desactive={estMoi}
          libelle="Recommander"
          orange
          icone={<KeyRound className={cn("size-[19px]", recommande ? "text-accent-foreground" : "text-accent")} aria-hidden />}
        />
        <BoutonAction onClick={() => partagerLien(`/regarder/${post.id}`, `Projet de ${a.prenom}`)} libelle="Partager" icone={<Send className="size-[18px]" aria-hidden />} />
      </div>

      <PanneauBas ouvert={commentairesOuverts} onOuvertChange={setCommentairesOuverts} titre={`${nbCommentaires} commentaire${nbCommentaires > 1 ? "s" : ""}`} hauteur="70">
        <ListeCommentaires postId={post.id} moiId={moiId} onNombre={(d) => setNbCommentaires((n) => n + d)} />
      </PanneauBas>
      <DialogueRecommander
        ouvert={recoOuverte}
        onOuvertChange={setRecoOuverte}
        cible={{ id: a.id, prenom: a.prenom }}
        postId={post.id}
        dejaRecommande={recommande}
        onChange={(r) => {
          setRecommande(r);
          setNbRecos((n) => n + (r ? 1 : -1));
        }}
      />
      {moiId && <DialogueSignaler ouvert={signalementOuvert} onOuvertChange={setSignalementOuvert} cibleType="post" cibleId={post.id} />}
    </article>
  );
}

function BoutonAction({
  onClick,
  libelle,
  icone,
  actif = false,
  orange = false,
  desactive = false,
}: {
  onClick: () => void;
  libelle: string;
  icone: React.ReactNode;
  actif?: boolean;
  orange?: boolean;
  desactive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desactive}
      aria-pressed={actif}
      className={cn(
        // Téléphone : icône au-dessus du libellé (comme LinkedIn) ; ordinateur : sur une ligne.
        "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11.5px] font-medium text-gris-600 transition-colors hover:bg-gris-50 disabled:opacity-40 sm:min-h-11 sm:flex-row sm:gap-1.5 sm:text-[12.5px]",
        "[&_svg]:shrink-0",
        actif && !orange && "text-noir",
        actif && orange && "bg-accent text-accent-foreground hover:bg-accent/85 sm:rounded-full",
      )}
    >
      {icone}
      <span className="whitespace-nowrap">{libelle}</span>
    </button>
  );
}
