import Link from "next/link";
import { FileText, Globe, Link2, MapPin, Pencil, School } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { styleBouton } from "@/components/ui/button";
import { Avatar } from "@/components/avatar";
import { BadgeDemo, BadgesMembre } from "@/components/badges-membre";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { BoutonSignaler } from "@/components/signaler";
import { BoutonEcrire } from "@/components/messagerie/bouton-ecrire";
import { CONTRATS, DOMAINES } from "@/lib/constantes";
import { cn, dateCourte, nomComplet } from "@/lib/utils";
import type { ProfilPublic } from "@/lib/types";

const COULEURS = {
  violet: "bg-violet",
  corail: "bg-corail",
  vert: "bg-vert",
  ambre: "bg-ambre",
  rose: "bg-rose",
} as const;

const libelle = (liste: readonly { valeur: string; libelle: string }[], v: string) =>
  liste.find((x) => x.valeur === v)?.libelle ?? v;

/**
 * En-tête du profil façon LinkedIn : bannière, avatar, identité, statut,
 * ce que je recherche, boutons de liens et d'action.
 */
export function EnTeteProfil({
  profil,
  ecoleNom,
  entrepriseNom,
  cvUrl,
  connecte,
  estMoi,
  suitDeja,
  peutEcrire,
  nbAbonnes,
}: {
  profil: ProfilPublic;
  ecoleNom: string | null;
  entrepriseNom: string | null;
  cvUrl: string | null;
  connecte: boolean;
  estMoi: boolean;
  suitDeja: boolean;
  peutEcrire: boolean;
  nbAbonnes: number;
}) {
  const junior = profil.statut !== "en_poste";
  return (
    <Card className="overflow-hidden">
      <div className={cn("h-28 sm:h-36", COULEURS[profil.banniere_couleur] ?? "bg-violet")} aria-hidden />
      <div className="px-5 pb-5">
        <div className="-mt-12 flex items-end justify-between gap-3 sm:-mt-16">
          <Avatar prenom={profil.prenom} nom={profil.nom} githubPseudo={profil.github_pseudo} taille="xl" className="h-24 w-24 border-4 border-white sm:h-32 sm:w-32" />
          <div className="flex flex-wrap justify-end gap-2 pb-1">
            {estMoi ? (
              <Link href="/profil" className={styleBouton({ variante: "secondaire" })}>
                <Pencil className="h-4 w-4" aria-hidden />
                Modifier mon profil
              </Link>
            ) : (
              <>
                <BoutonSuivre suiviId={profil.id} suitDeja={suitDeja} connecte={connecte} />
                {connecte && <BoutonEcrire destId={profil.id} peutEcrire={peutEcrire} />}
              </>
            )}
          </div>
        </div>

        <div className="mt-3">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-medium">
            {nomComplet(profil)} {profil.demo && <BadgeDemo />}
          </h1>
          {profil.titre && <p className="mt-0.5">{profil.titre}</p>}
          <div className="mt-2">
            <BadgesMembre membre={profil} entrepriseNom={entrepriseNom} />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-texte-doux">
            {profil.ville && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden />
                {profil.ville}
              </span>
            )}
            {ecoleNom && (
              <span className="inline-flex items-center gap-1">
                <School className="h-4 w-4" aria-hidden />
                {ecoleNom}
              </span>
            )}
            {!junior && (profil.poste || entrepriseNom) && (
              <span>{[profil.poste, entrepriseNom].filter(Boolean).join(" chez ")}</span>
            )}
            <span>
              {nbAbonnes} abonné{nbAbonnes > 1 ? "s" : ""}
            </span>
          </p>
        </div>

        {/* Ce que je recherche */}
        {junior && (profil.recherche_contrats.length > 0 || profil.domaines.length > 0) && (
          <div className="mt-4 rounded-[12px] bg-violet-clair/60 p-3 text-sm">
            <p className="font-medium text-violet-texte">Ce que je recherche</p>
            <p className="mt-1">
              {profil.recherche_contrats.map((c) => libelle(CONTRATS, c)).join(", ") || "Ouvert aux propositions"}
              {profil.domaines.length > 0 && <> · {profil.domaines.map((d) => libelle(DOMAINES, d)).join(", ")}</>}
              {profil.disponibilite && <> · disponible à partir du {dateCourte(profil.disponibilite)}</>}
            </p>
          </div>
        )}
        {!junior && profil.domaines.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {profil.domaines.map((d) => (
              <Badge key={d} couleur="violet">
                {libelle(DOMAINES, d)}
              </Badge>
            ))}
          </div>
        )}

        {/* Boutons de liens */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {junior &&
            (connecte ? (
              cvUrl ? (
                <a href={cvUrl} target="_blank" rel="noopener noreferrer nofollow" className={styleBouton({ taille: "sm" })}>
                  <FileText className="h-4 w-4" aria-hidden />
                  CV
                </a>
              ) : null
            ) : (
              <Link href={`/connexion?suite=/u/${profil.pseudo}`} className={styleBouton({ variante: "fantome", taille: "sm" })}>
                <FileText className="h-4 w-4" aria-hidden />
                Connecte-toi pour voir le CV
              </Link>
            ))}
          {profil.github_pseudo && (
            <a
              href={`https://github.com/${profil.github_pseudo}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={styleBouton({ variante: "secondaire", taille: "sm" })}
            >
              <Link2 className="h-4 w-4" aria-hidden />
              GitHub
            </a>
          )}
          {profil.linkedin_url && (
            <a href={profil.linkedin_url} target="_blank" rel="noopener noreferrer nofollow" className={styleBouton({ variante: "secondaire", taille: "sm" })}>
              <Link2 className="h-4 w-4" aria-hidden />
              LinkedIn
            </a>
          )}
          {profil.portfolio_url && (
            <a href={profil.portfolio_url} target="_blank" rel="noopener noreferrer nofollow" className={styleBouton({ variante: "secondaire", taille: "sm" })}>
              <Globe className="h-4 w-4" aria-hidden />
              Portfolio
            </a>
          )}
          {!estMoi && connecte && <BoutonSignaler cibleType="profil" cibleId={profil.id} className="ml-auto" />}
        </div>
      </div>
    </Card>
  );
}
