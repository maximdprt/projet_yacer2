import Link from "next/link";
import { ExternalLink, Repeat2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/avatar";
import { BadgeDemo, BadgesMembre } from "@/components/badges-membre";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { CarteGithub } from "@/components/post/carte-github";
import { TagsStack } from "@/components/post/tags";
import { ActionsPost, MenuPost, TexteDepliable } from "@/components/post/elements-carte";
import { ApparitionDouce } from "@/components/post/apparition";
import { LIBELLES_CONSTRUIT_AVEC } from "@/lib/constantes";
import { dateRelative, nomComplet } from "@/lib/utils";
import type { MonProfil, ProjetAvecAuteur } from "@/lib/types";

/**
 * Carte de post façon LinkedIn (en plus tech) :
 * bandeau « X a republié », en-tête (avatar à anneau, nom, badge, titre, date, « … », « + Suivre »),
 * texte « … voir plus », carte GitHub façon terminal, tags de stack, badge IA neutre,
 * compteurs, puis J'aime · Commenter · Republier · Envoyer · Recommander (si autorisé).
 *
 * Server Component : les parties interactives sont des composants client.
 * `suitAuteur` : si fourni, affiche « + Suivre » (absent = on ne montre pas un état faux).
 */
export function CartePost({
  projet,
  moi,
  republiePar,
  republicationCommentaire,
  suitAuteur,
}: {
  projet: ProjetAvecAuteur;
  moi: MonProfil | null;
  republiePar?: { pseudo: string; prenom: string; nom: string } | null;
  republicationCommentaire?: string | null;
  suitAuteur?: boolean;
}) {
  const auteur = projet.auteur;
  const estAuteur = moi?.id === projet.auteur_id;
  const peutRecommander = !!moi?.pro_verifie && moi.statut === "en_poste" && !estAuteur;

  return (
    <ApparitionDouce>
      <Card className="overflow-hidden">
        <article aria-labelledby={`titre-${projet.id}`}>
          {republiePar && (
            <div className="border-b border-bordure px-4 py-2 text-xs text-texte-doux">
              <p className="flex items-center gap-1.5">
                <Repeat2 className="h-3.5 w-3.5" aria-hidden />
                <Link href={`/in/${republiePar.pseudo}`} className="font-medium text-texte hover:text-violet-texte hover:underline">
                  {republiePar.prenom}
                </Link>{" "}
                a republié
              </p>
              {republicationCommentaire && (
                <p className="mt-1 whitespace-pre-wrap text-sm text-texte">{republicationCommentaire}</p>
              )}
            </div>
          )}

          {/* En-tête */}
          <header className="flex items-start gap-3 px-4 pt-3">
            {auteur ? (
              <Link href={`/in/${auteur.pseudo}`} className="shrink-0" aria-label={`Profil de ${nomComplet(auteur)}`}>
                <Avatar prenom={auteur.prenom} nom={auteur.nom} githubPseudo={auteur.github_pseudo} statut={auteur.statut} />
              </Link>
            ) : (
              <Avatar prenom="?" nom="?" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {auteur && (
                  <Link href={`/in/${auteur.pseudo}`} className="text-sm font-medium hover:text-violet-texte hover:underline">
                    {nomComplet(auteur)}
                  </Link>
                )}
                {auteur && <BadgesMembre membre={auteur} />}
                {projet.demo && <BadgeDemo />}
              </div>
              {auteur?.titre && <p className="truncate text-xs text-texte-doux">{auteur.titre}</p>}
              <p className="text-xs text-texte-doux">
                <time dateTime={projet.created_at}>{dateRelative(projet.created_at)}</time>
                {projet.updated_at !== projet.created_at && " · modifié"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {auteur && !estAuteur && suitAuteur !== undefined && !suitAuteur && (
                <BoutonSuivre suiviId={auteur.id} suitDeja={false} connecte={!!moi} />
              )}
              <MenuPost projetId={projet.id} enregistre={projet.enregistre} connecte={!!moi} estAuteur={estAuteur} />
            </div>
          </header>

          {/* Contenu */}
          <div className="space-y-3 px-4 pb-2 pt-3">
            <h3 id={`titre-${projet.id}`} className="text-base font-medium">
              <Link href={`/projet/${projet.id}`} className="hover:text-violet-texte hover:underline">
                {projet.titre}
              </Link>
            </h3>
            <TexteDepliable texte={projet.texte} />
            <CarteGithub url={projet.github_url} />
            <div className="flex flex-wrap items-center gap-2">
              <TagsStack stack={projet.stack} />
              <Badge couleur="gris" className="font-mono">
                {LIBELLES_CONSTRUIT_AVEC[projet.construit_avec]}
              </Badge>
            </div>
            {projet.demo_url && (
              <a
                href={projet.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-vert/50 bg-vert-clair px-3 py-1 text-sm font-medium text-vert-texte hover:border-vert"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                Voir la démo
              </a>
            )}
          </div>

          <ActionsPost
            projetId={projet.id}
            nbLikes={projet.nb_likes}
            nbCommentaires={projet.nb_commentaires}
            nbRepublications={projet.nb_republications}
            aime={projet.aime}
            republie={projet.republie}
            connecte={!!moi}
            peutRecommander={peutRecommander}
          />
        </article>
      </Card>
    </ApparitionDouce>
  );
}
