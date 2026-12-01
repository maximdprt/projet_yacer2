import Link from "next/link";
import { DoorOpen, FileText, Globe, Link2, MapPin, Pencil, School } from "lucide-react";
import { Card } from "@/components/ui/card";
import { styleBouton } from "@/components/ui/button";
import { Avatar } from "@/components/avatar";
import { BadgeDemo, BadgesMembre } from "@/components/badges-membre";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { BoutonMessage } from "@/components/messagerie/bouton-message";
import { MenuPlusProfil } from "@/components/profil/menu-plus";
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

/** Projet du junior que le pro a commenté : il peut le recommander depuis là. */
export type ProjetRecommandable = { id: string; titre: string };

/**
 * En-tête du profil façon LinkedIn (décision 23) :
 * bannière, avatar rond qui chevauche la bannière (anneau de couleur selon le statut),
 * nom, titre, ville, école, abonnés ; boutons Message, Suivre, Recommander, Plus ;
 * boutons de liens (CV, GitHub, LinkedIn, portfolio) ; encadré « Ouvert à ».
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
  projetsRecommandables,
  moiProVerifie,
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
  projetsRecommandables: ProjetRecommandable[];
  moiProVerifie: boolean;
}) {
  const junior = profil.statut !== "en_poste";
  const montrerRecommander = connecte && !estMoi && junior && moiProVerifie;

  return (
    <Card className="overflow-hidden">
      <div className={cn("relative h-32 sm:h-44", COULEURS[profil.banniere_couleur] ?? "bg-violet")} aria-hidden>
        {estMoi && (
          <span className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-texte-doux">
            <Pencil className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className="px-6 pb-6">
        <div className="-mt-16 flex items-end justify-between gap-3 sm:-mt-20">
          <Avatar
            prenom={profil.prenom}
            nom={profil.nom}
            githubPseudo={profil.github_pseudo}
            statut={profil.statut}
            taille="xl"
            className="[&>span:first-child]:h-28 [&>span:first-child]:w-28 sm:[&>span:first-child]:h-36 sm:[&>span:first-child]:w-36"
          />
          {estMoi && (
            <Link
              href="/profil/modifier#identite"
              aria-label="Modifier mon profil"
              className="mb-1 rounded-full p-2 text-texte-doux hover:bg-fond"
            >
              <Pencil className="h-5 w-5" aria-hidden />
            </Link>
          )}
        </div>

        <div className="mt-3">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-medium">
            {nomComplet(profil)} {profil.demo && <BadgeDemo />}
          </h1>
          {profil.titre && <p className="mt-0.5 text-base">{profil.titre}</p>}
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
          </p>
          <p className="mt-1 text-sm font-medium text-violet-texte">
            {nbAbonnes} abonné{nbAbonnes > 1 ? "s" : ""}
          </p>
        </div>

        {/* Boutons d'action : Message, Suivre, Recommander, Plus */}
        {!estMoi && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {connecte && <BoutonMessage destId={profil.id} peutEcrire={peutEcrire} />}
            <BoutonSuivre suiviId={profil.id} suitDeja={suitDeja} connecte={connecte} />
            {montrerRecommander && (
              <details className="relative">
                <summary className={cn(styleBouton({ variante: "recommandation" }), "cursor-pointer list-none")}>
                  <DoorOpen className="h-4 w-4" aria-hidden />
                  Recommander
                </summary>
                <div className="absolute left-0 z-20 mt-2 w-72 rounded-[16px] border border-bordure bg-white p-3 text-sm shadow-lg">
                  {projetsRecommandables.length === 0 ? (
                    <p className="text-texte-doux">
                      Une recommandation est toujours rattachée à un projet relu : laisse d&apos;abord un conseil en commentaire
                      sur l&apos;un de ses projets.
                    </p>
                  ) : (
                    <>
                      <p className="mb-2 text-xs text-texte-doux">Choisis le projet que tu as relu :</p>
                      <ul className="space-y-1">
                        {projetsRecommandables.map((p) => (
                          <li key={p.id}>
                            <Link href={`/projet/${p.id}#porte`} className="block rounded-md px-2 py-1.5 hover:bg-corail-clair">
                              {p.titre}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </details>
            )}
            <MenuPlusProfil pseudo={profil.pseudo} profilId={profil.id} connecte={connecte} />
          </div>
        )}

        {/* Boutons de liens */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {junior &&
            (connecte ? (
              cvUrl ? (
                <a href={cvUrl} target="_blank" rel="noopener noreferrer nofollow" className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                  <FileText className="h-4 w-4" aria-hidden />
                  CV
                </a>
              ) : null
            ) : (
              <Link href={`/connexion?suite=/in/${profil.pseudo}`} className={styleBouton({ variante: "fantome", taille: "sm" })}>
                <FileText className="h-4 w-4" aria-hidden />
                Connecte-toi pour voir le CV
              </Link>
            ))}
          {profil.github_pseudo && (
            <a
              href={`https://github.com/${profil.github_pseudo}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={cn(styleBouton({ variante: "secondaire", taille: "sm" }), "font-mono")}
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
        </div>

        {/* Encadré « Ouvert à » (comme « Open to work » sur LinkedIn) */}
        {junior && (profil.recherche_contrats.length > 0 || profil.domaines.length > 0) && (
          <div className="mt-4 rounded-[16px] bg-violet-clair p-4 text-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-violet-texte">Ouvert à</p>
              {estMoi && (
                <Link href="/profil/modifier#recherche" aria-label="Modifier « Ouvert à »" className="text-violet-texte">
                  <Pencil className="h-4 w-4" aria-hidden />
                </Link>
              )}
            </div>
            <p className="mt-1 text-texte">
              {profil.recherche_contrats.map((c) => libelle(CONTRATS, c)).join(", ") || "Ouvert aux propositions"}
              {profil.domaines.length > 0 && <> · {profil.domaines.map((d) => libelle(DOMAINES, d)).join(", ")}</>}
            </p>
            {profil.disponibilite && (
              <p className="mt-0.5 text-xs text-violet-texte">Disponible à partir du {dateCourte(profil.disponibilite)}</p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
