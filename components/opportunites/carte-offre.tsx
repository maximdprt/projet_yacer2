"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bookmark, Check, ChevronDown, FileText, Flag, FolderGit2, LayoutGrid, MoreHorizontal, Send, type LucideIcon } from "lucide-react";
import { basculerOffreEnregistree, postuler } from "@/lib/actions/offres";
import { Avatar } from "@/components/avatar";
import { PanneauBas } from "@/components/panneau-bas";
import { DialogueSignaler } from "@/components/post/dialogue-signaler";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LIBELLE_CONTRAT, LIBELLE_MODE, ilYA, moisCourt } from "@/lib/format";
import { texteDistance, type InfosCandidat, type OffreCarte } from "@/components/opportunites/types";
import { cn } from "@/lib/utils";

/**
 * Carte d'offre (section 5.6) : entreprise, lieu, mode, distance, date ; titre ; durée, début,
 * niveau ; « pourquoi pour toi » (pastilles à coche verte) ; nombre de candidatures ; Postuler.
 * Le score du classement n'est jamais affiché : seulement les raisons.
 */
export function CarteOffre({
  offre,
  raisons = [],
  distance = null,
  nbCandidatures = null,
  dejaPostule,
  enregistree: enregistreeInitiale,
  candidat,
  nomsSecteurs,
}: {
  offre: OffreCarte;
  raisons?: string[];
  distance?: number | null;
  nbCandidatures?: number | null;
  dejaPostule: boolean;
  enregistree: boolean;
  candidat: InfosCandidat | null;
  nomsSecteurs: Record<string, string>;
}) {
  const [postule, setPostule] = useState(dejaPostule);
  const [enregistree, setEnregistree] = useState(enregistreeInitiale);
  const [nb, setNb] = useState(nbCandidatures);
  const [details, setDetails] = useState(false);
  const [panneau, setPanneau] = useState(false);
  const [signalement, setSignalement] = useState(false);
  const [message, setMessage] = useState("");
  const [enCours, demarrer] = useTransition();
  const e = offre.entreprise;

  const ligneLieu = [offre.commune_nom, LIBELLE_MODE[offre.mode], texteDistance(distance), ilYA(offre.created_at)].filter(Boolean).join(" · ");
  const ligneConditions = [
    LIBELLE_CONTRAT[offre.type],
    offre.duree_mois ? `${offre.duree_mois} mois` : null,
    offre.debut ? `début ${moisCourt(offre.debut)}` : null,
    offre.niveau,
  ]
    .filter(Boolean)
    .join(" · ");

  function basculerEnregistrement() {
    const suivant = !enregistree;
    setEnregistree(suivant);
    demarrer(async () => {
      const r = await basculerOffreEnregistree(offre.id, suivant);
      if (!r.ok) {
        setEnregistree(!suivant);
        toast.error(r.erreur);
      } else toast.success(r.message);
    });
  }

  function envoyer() {
    demarrer(async () => {
      const r = await postuler({ offreId: offre.id, message });
      if (!r.ok) return void toast.error(r.erreur);
      setPostule(true);
      setNb((n) => (n === null ? n : n + 1));
      setPanneau(false);
      setMessage("");
      toast.success("Candidature envoyée ! Tu suis son statut dans l'onglet Candidatures.");
    });
  }

  return (
    <article className="border-b border-border bg-white p-4 md:rounded-xl md:border">
      <header className="flex items-start gap-3">
        {e ? (
          <Link href={`/e/${e.slug}`} aria-label={`Page de ${e.nom}`}>
            <Avatar profil={{ id: e.id, nom: e.nom, logo_url: e.logo_url }} taille={44} carre />
          </Link>
        ) : null}
        <div className="min-w-0 flex-1">
          {e && (
            <Link href={`/e/${e.slug}`} className="text-[14px] font-semibold text-noir hover:underline">
              {e.nom}
            </Link>
          )}
          <p className="truncate text-[12.5px] text-gris-500">{ligneLieu}</p>
        </div>
        <button
          type="button"
          onClick={basculerEnregistrement}
          aria-pressed={enregistree}
          aria-label={enregistree ? "Retirer des offres enregistrées" : "Enregistrer l'offre"}
          className="-mr-1 flex size-11 items-center justify-center rounded-full hover:bg-gris-100"
        >
          <Bookmark className={cn("size-5", enregistree ? "fill-noir text-noir" : "text-gris-500")} aria-hidden />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Plus d'actions" className="-mr-2 flex size-11 items-center justify-center rounded-full text-gris-500 hover:bg-gris-100">
            <MoreHorizontal className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setSignalement(true)}>
              <Flag className="size-4" aria-hidden /> Signaler l&apos;offre
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <h3 className="mt-3 text-[16px] font-semibold leading-snug text-noir">{offre.titre}</h3>
      <p className="mt-1 text-[13px] text-gris-600">{ligneConditions}</p>

      {raisons.length > 0 && (
        <div className="mt-3">
          <p className="sr-only">Pourquoi cette offre pour toi :</p>
          <ul className="flex flex-wrap gap-1.5">
            {raisons.map((r) => (
              <li key={r} className="inline-flex items-center gap-1 rounded-full border border-border bg-gris-50 px-2.5 py-1 text-[12.5px] font-medium text-noir">
                <Check className="size-3.5 text-accent-fonce" strokeWidth={3} aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {details && (
        <div className="mt-3 space-y-3 rounded-xl bg-gris-50 p-3">
          {offre.secteur && <p className="text-[12.5px] text-gris-500">Secteur : {nomsSecteurs[offre.secteur] ?? offre.secteur}</p>}
          {offre.description && <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-noir">{offre.description}</p>}
          {offre.technologies.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {offre.technologies.map((t) => (
                <li key={t} className="rounded-md border border-border bg-white px-2 py-0.5 font-mono text-[12px]">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {offre.demo && <p className="text-[12px] text-gris-500">Offre de démonstration créée pour Sezam.</p>}
        </div>
      )}

      <footer className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDetails((d) => !d)}
          aria-expanded={details}
          className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-gris-600 hover:text-noir"
        >
          {details ? "Moins de détails" : "Détails"}
          <ChevronDown className={cn("size-4 transition-transform", details && "rotate-180")} aria-hidden />
        </button>
        <span className="flex-1 whitespace-nowrap text-right text-[12.5px] text-gris-500">
          {nb !== null && `${nb} candidature${nb > 1 ? "s" : ""}`}
        </span>
        {postule ? (
          <span className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-[13.5px] font-semibold text-noir">
            <Check className="size-4" aria-hidden /> Candidature envoyée
          </span>
        ) : (
          <Button size="sm" className="h-10 px-5" onClick={() => setPanneau(true)} disabled={!candidat}>
            Postuler
          </Button>
        )}
      </footer>

      <PanneauBas
        ouvert={panneau}
        onOuvertChange={setPanneau}
        titre="Postuler"
        description={`${offre.titre}${e ? ` · ${e.nom}` : ""}`}
        pied={
          <Button className="w-full" onClick={envoyer} disabled={enCours || !candidat}>
            <Send className="size-4" aria-hidden /> Envoyer ma candidature
          </Button>
        }
      >
        {candidat && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-[13px] font-medium text-gris-600">Ce qui sera envoyé aux recruteurs</p>
              <ul className="divide-y divide-border rounded-xl border border-border">
                <li className="flex items-center gap-3 p-3">
                  <Avatar profil={candidat} taille={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">
                      Ton profil Sezam — {candidat.prenom} {candidat.nom}
                    </span>
                    <span className="block truncate font-mono text-[12px] text-gris-500">@{candidat.pseudo}</span>
                  </span>
                  <Check className="size-4 text-noir" aria-hidden />
                </li>
                <LigneRecap icone={FileText} ok={candidat.cv} libelle="CV" detail={candidat.cv ? "Ton CV" : "Pas encore de CV"} />
                <LigneRecap icone={FolderGit2} ok={!!candidat.github} libelle="GitHub" detail={candidat.github ? `github.com/${candidat.github}` : "Pas de lien GitHub"} mono />
                <LigneRecap icone={LayoutGrid} ok={candidat.nbProjets > 0} libelle="Projets" detail={`${candidat.nbProjets} projet${candidat.nbProjets > 1 ? "s" : ""} publié${candidat.nbProjets > 1 ? "s" : ""}`} />
              </ul>
              {(!candidat.cv || !candidat.github) && (
                <Link href="/profil/modifier" className="mt-2 inline-block text-[13px] font-medium underline underline-offset-4">
                  Compléter mon profil
                </Link>
              )}
            </div>
            <div>
              <label htmlFor={`message-${offre.id}`} className="mb-1.5 block text-[13px] font-medium text-gris-600">
                Message (facultatif)
              </label>
              <textarea
                id={`message-${offre.id}`}
                value={message}
                onChange={(ev) => setMessage(ev.target.value.slice(0, 500))}
                rows={4}
                maxLength={500}
                placeholder="Quelques mots sur ta motivation, un projet dont tu es fier…"
                className="w-full resize-none rounded-xl border border-input px-3 py-2 text-[14px] outline-none focus:border-noir"
              />
              <p className="text-right font-mono text-[11.5px] text-gris-500">{message.length}/500</p>
            </div>
          </div>
        )}
      </PanneauBas>

      <DialogueSignaler ouvert={signalement} onOuvertChange={setSignalement} cibleType="offre" cibleId={offre.id} />
    </article>
  );
}

function LigneRecap({ icone: Icone, ok, libelle, detail, mono = false }: { icone: LucideIcon; ok: boolean; libelle: string; detail: string; mono?: boolean }) {
  return (
    <li className="flex items-center gap-3 p-3">
      <span className="flex size-9 items-center justify-center rounded-full bg-gris-100">
        <Icone className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium">{libelle}</span>
        <span className={cn("block truncate text-[12.5px] text-gris-500", mono && "font-mono")}>{detail}</span>
      </span>
      {ok ? <Check className="size-4 text-noir" aria-hidden /> : <span className="text-[12px] text-gris-400">absent</span>}
    </li>
  );
}
