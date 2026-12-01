import Link from "next/link";
import { DoorOpen, ExternalLink, MessageCircle, MoreHorizontal, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/avatar";
import { BadgeDemo, BadgesMembre } from "@/components/badges-membre";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { BoutonSignaler } from "@/components/signaler";
import { BoutonLike } from "@/components/projets/bouton-like";
import { BoutonPartager, TexteDepliable } from "@/components/projets/elements-carte";
import { LIBELLES_CONSTRUIT_AVEC } from "@/lib/constantes";
import { analyserUrlGithub, apercuGithub, dateRelative, nomComplet } from "@/lib/utils";
import type { MonProfil, ProjetAvecAuteur } from "@/lib/types";

/**
 * Carte de post (façon LinkedIn, plus de détail tech).
 * Server Component : les parties interactives sont des composants client.
 *
 * `suitAuteur` (facultatif) : si fourni, affiche le bouton « Suivre » dans l'en-tête.
 * Sans cette information (ex. sur un profil, où le bouton est déjà dans l'en-tête),
 * le bouton n'est pas affiché pour ne jamais montrer un état faux.
 */
export function CartePost({
  projet,
  moi,
  suitAuteur,
}: {
  projet: ProjetAvecAuteur;
  moi: MonProfil | null;
  suitAuteur?: boolean;
}) {
  const auteur = projet.auteur;
  const depot = analyserUrlGithub(projet.github_url);
  const apercu = apercuGithub(projet.github_url);
  const estAuteur = moi?.id === projet.auteur_id;
  const peutRecommander = !!moi?.pro_verifie && moi.statut === "en_poste" && !estAuteur;
  const avecIA = projet.construit_avec !== "sans_ia";

  return (
    <Card className="overflow-hidden">
      <article aria-labelledby={`titre-${projet.id}`}>
        {/* En-tête */}
        <header className="flex items-start gap-3 px-4 pt-4">
          {auteur ? (
            <Link href={`/u/${auteur.pseudo}`} className="shrink-0" aria-label={`Profil de ${nomComplet(auteur)}`}>
              <Avatar prenom={auteur.prenom} nom={auteur.nom} githubPseudo={auteur.github_pseudo} />
            </Link>
          ) : (
            <Avatar prenom="?" nom="?" />
          )}
          <div className="min-w-0 flex-1">
            {auteur && (
              <Link href={`/u/${auteur.pseudo}`} className="text-sm font-medium hover:text-violet-texte hover:underline">
                {nomComplet(auteur)}
              </Link>
            )}
            {auteur?.titre && <p className="truncate text-xs text-texte-doux">{auteur.titre}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {auteur && <BadgesMembre membre={auteur} />}
              {projet.demo && <BadgeDemo />}
              <span className="text-xs text-texte-doux">· {dateRelative(projet.created_at)}</span>
            </div>
          </div>
          {auteur && moi && !estAuteur && suitAuteur !== undefined && (
            <BoutonSuivre suiviId={auteur.id} suitDeja={suitAuteur} connecte />
          )}
        </header>

        {/* Texte */}
        <div className="px-4 pt-3">
          <h3 id={`titre-${projet.id}`} className="mb-1 text-base font-medium">
            <Link href={`/p/${projet.id}`} className="hover:text-violet-texte hover:underline">
              {projet.titre}
            </Link>
          </h3>
          <TexteDepliable texte={projet.texte} />
        </div>

        {/* Carte GitHub (image d'aperçu générée par GitHub : rien n'est hébergé chez nous) */}
        <a
          href={projet.github_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-4 mt-3 block overflow-hidden rounded-lg border border-bordure hover:border-violet"
        >
          {apercu && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={apercu} alt="" className="aspect-[2/1] w-full bg-fond object-cover" loading="lazy" />
          )}
          <div className="flex items-center gap-2 px-3 py-2 text-sm">
            <span className="font-medium">GitHub</span>
            <span className="truncate text-texte-doux">{depot ? `${depot.owner}/${depot.repo}` : projet.github_url}</span>
            <ExternalLink className="ml-auto h-4 w-4 shrink-0 text-texte-doux" aria-hidden />
            <span className="sr-only">(ouvre un nouvel onglet)</span>
          </div>
        </a>

        {/* Démo, tags, badge IA */}
        <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
          {projet.demo_url && (
            <a
              href={projet.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-violet px-3 py-1 text-xs font-medium text-white hover:bg-violet-texte"
            >
              Voir la démo
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          )}
          {projet.stack.map((t) => (
            <Badge key={t} couleur="violet">
              {t}
            </Badge>
          ))}
          {avecIA && (
            // Badge NEUTRE : l'IA n'est ni pénalisée ni interdite (point T1).
            <Badge couleur="gris" title="Information donnée par l'auteur, sans aucun effet sur l'affichage">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              {LIBELLES_CONSTRUIT_AVEC[projet.construit_avec]}
            </Badge>
          )}
        </div>

        {/* Compteurs */}
        <div className="mx-4 mt-3 flex items-center gap-3 border-b border-bordure pb-2 text-xs text-texte-doux">
          <span>{projet.nb_likes} j&apos;aime</span>
          <Link href={`/p/${projet.id}#commentaires`} className="hover:underline">
            {projet.nb_commentaires} commentaire{projet.nb_commentaires > 1 ? "s" : ""}
          </Link>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 px-2 py-1">
          <BoutonLike projetId={projet.id} aime={projet.aime} nbLikes={projet.nb_likes} connecte={!!moi} />
          <Link
            href={`/p/${projet.id}#commentaires`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium text-texte-doux hover:bg-fond"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Commenter
          </Link>
          {peutRecommander && (
            <Link
              href={`/p/${projet.id}#porte`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium text-corail-texte hover:bg-corail-clair"
            >
              <DoorOpen className="h-4 w-4" aria-hidden />
              Recommander
            </Link>
          )}
          <BoutonPartager chemin={`/p/${projet.id}`} />
          <details className="relative">
            <summary
              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-md text-texte-doux hover:bg-fond"
              aria-label="Plus d'actions"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
            </summary>
            <div className="absolute right-0 z-10 mt-1 w-72 rounded-[12px] border border-bordure bg-white p-2 shadow-sm">
              <Link href={`/p/${projet.id}`} className="block rounded-md px-2 py-1 text-xs text-texte-doux hover:bg-fond">
                Ouvrir le projet
              </Link>
              {estAuteur && (
                <Link href={`/publier/${projet.id}`} className="block rounded-md px-2 py-1 text-xs text-texte-doux hover:bg-fond">
                  Modifier
                </Link>
              )}
              {moi && !estAuteur && <BoutonSignaler cibleType="projet" cibleId={projet.id} />}
              {!moi && (
                <Link href="/connexion" className="block rounded-md px-2 py-1 text-xs text-texte-doux hover:bg-fond">
                  Se connecter pour signaler
                </Link>
              )}
            </div>
          </details>
        </div>
      </article>
    </Card>
  );
}
