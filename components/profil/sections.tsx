import Link from "next/link";
import { DoorOpen, GraduationCap, Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { TYPES_EXPERIENCE } from "@/lib/constantes";
import { cn, dateCourte, dateRelative, nomComplet } from "@/lib/utils";
import type { AuteurResume, Experience, Formation, Onglet } from "@/lib/types";

/**
 * Carte de section du profil (titre + contenu), empilée comme sur LinkedIn.
 * `lienModifier` affiche le crayon sur son propre profil.
 */
export function SectionProfil({
  titre,
  action,
  children,
  id,
  lienModifier,
}: {
  titre: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
  lienModifier?: string | null;
}) {
  const idTitre = id ? `${id}-titre` : undefined;
  return (
    <Card id={id} className="scroll-mt-20 p-6" aria-labelledby={idTitre}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={idTitre} className="text-xl font-medium">
          {titre}
        </h2>
        <div className="flex items-center gap-2">
          {action}
          {lienModifier && (
            <Link href={lienModifier} aria-label={`Modifier la section ${titre}`} className="rounded-full p-2 text-texte-doux hover:bg-fond">
              <Pencil className="h-5 w-5" aria-hidden />
            </Link>
          )}
        </div>
      </div>
      {children}
    </Card>
  );
}

/** Onglets de rangement des projets (« Tous » + onglets du junior). Navigation par ?onglet=. */
export function BarreOnglets({ pseudo, onglets, actif }: { pseudo: string; onglets: Onglet[]; actif: string | null }) {
  if (onglets.length === 0) return null;
  const lien = (id: string | null) => (id ? `/in/${pseudo}?onglet=${id}#projets` : `/in/${pseudo}#projets`);
  return (
    <nav aria-label="Onglets des projets" className="mb-4 flex flex-wrap gap-2">
      {[{ id: null, nom: "Tous" }, ...onglets].map((o) => (
        <Link
          key={o.id ?? "tous"}
          href={lien(o.id)}
          aria-current={actif === o.id ? "page" : undefined}
          className={cn(
            "rounded-full border px-3 py-1 text-sm",
            actif === o.id ? "border-violet bg-violet-clair text-violet-texte" : "border-bordure bg-white text-texte-doux hover:text-texte",
          )}
        >
          {o.nom}
        </Link>
      ))}
    </nav>
  );
}

const libelleType = (t: string) => TYPES_EXPERIENCE.find((x) => x.valeur === t)?.libelle ?? t;

/** Expériences tech (titre, organisation, type, dates, stack, description). */
export function ListeExperiences({ experiences }: { experiences: Experience[] }) {
  if (experiences.length === 0) return <p className="text-sm text-texte-doux">Aucune expérience renseignée.</p>;
  return (
    <ul className="divide-y divide-bordure">
      {experiences.map((e) => (
        <li key={e.id} className="py-3 first:pt-0 last:pb-0">
          <p className="font-medium">{e.titre}</p>
          <p className="text-sm">
            {e.organisation} · {libelleType(e.type)}
          </p>
          <p className="text-xs text-texte-doux">
            {dateCourte(e.debut)} – {e.fin ? dateCourte(e.fin) : "aujourd'hui"}
          </p>
          {e.description && <p className="mt-1 whitespace-pre-wrap text-sm">{e.description}</p>}
          {e.stack.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {e.stack.map((s) => (
                <Badge key={s} couleur="violet" className="font-mono">
                  {s}
                </Badge>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export type RecommandationAffichee = {
  id: string;
  message: string;
  poste_vise: string | null;
  repondu_at: string | null;
  created_at: string;
  projet: { id: string; titre: string } | null;
  pro: AuteurResume | null;
};

/** Recommandations affichées par le junior, chacune rattachée au projet relu (la preuve). */
export function ListeRecommandations({ recommandations }: { recommandations: RecommandationAffichee[] }) {
  if (recommandations.length === 0) return <p className="text-sm text-texte-doux">Aucune recommandation affichée.</p>;
  return (
    <ul className="space-y-4">
      {recommandations.map((r) => (
        <li key={r.id} className="rounded-[16px] border border-corail/30 bg-corail-clair/40 p-4">
          {r.pro && (
            <div className="flex items-start gap-3">
              <Avatar prenom={r.pro.prenom} nom={r.pro.nom} githubPseudo={r.pro.github_pseudo} statut={r.pro.statut} taille="sm" />
              <div className="min-w-0">
                <Link href={`/in/${r.pro.pseudo}`} className="font-medium hover:underline">
                  {nomComplet(r.pro)}
                </Link>
                <div className="mt-0.5">
                  <BadgesMembre membre={r.pro} />
                </div>
              </div>
            </div>
          )}
          <p className="mt-3 whitespace-pre-wrap text-sm">« {r.message} »</p>
          <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-corail-texte">
            <DoorOpen className="h-3.5 w-3.5" aria-hidden />
            Après relecture du projet{" "}
            {r.projet ? (
              <Link href={`/projet/${r.projet.id}`} className="font-medium underline">
                {r.projet.titre}
              </Link>
            ) : (
              "supprimé"
            )}
            {r.poste_vise && <> · poste visé : {r.poste_vise}</>}
            <span className="text-texte-doux">· {dateRelative(r.repondu_at ?? r.created_at)}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

export type ActiviteCommentaire = {
  id: string;
  contenu: string;
  created_at: string;
  projet: { id: string; titre: string } | null;
};

/** Activité récente : derniers conseils laissés et derniers projets publiés. */
export function ListeActivite({
  commentaires,
  projets,
}: {
  commentaires: ActiviteCommentaire[];
  projets: { id: string; titre: string; created_at: string }[];
}) {
  const elements = [
    ...commentaires.map((c) => ({
      cle: "c" + c.id,
      date: c.created_at,
      contenu: (
        <>
          A commenté{" "}
          {c.projet ? (
            <Link href={`/projet/${c.projet.id}`} className="font-medium hover:underline">
              {c.projet.titre}
            </Link>
          ) : (
            "un projet"
          )}{" "}
          : <span className="text-texte-doux">« {c.contenu.length > 120 ? c.contenu.slice(0, 120) + "…" : c.contenu} »</span>
        </>
      ),
    })),
    ...projets.map((p) => ({
      cle: "p" + p.id,
      date: p.created_at,
      contenu: (
        <>
          A publié{" "}
          <Link href={`/projet/${p.id}`} className="font-medium hover:underline">
            {p.titre}
          </Link>
        </>
      ),
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  if (elements.length === 0) return <p className="text-sm text-texte-doux">Pas encore d&apos;activité.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {elements.map((e) => (
        <li key={e.cle}>
          {e.contenu} <span className="text-xs text-texte-doux">· {dateRelative(e.date)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Formation (école, diplôme, dates). */
export function ListeFormations({ formations }: { formations: Formation[] }) {
  if (formations.length === 0) return <p className="text-sm text-texte-doux">Aucune formation renseignée.</p>;
  return (
    <ul className="divide-y divide-bordure">
      {formations.map((f) => (
        <li key={f.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-violet-clair text-violet-texte">
            <GraduationCap className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-medium">{f.ecole_nom}</p>
            {f.diplome && <p className="text-sm">{f.diplome}</p>}
            {(f.debut || f.fin) && (
              <p className="text-xs text-texte-doux">
                {f.debut ? new Date(f.debut).getFullYear() : "…"} – {f.fin ? new Date(f.fin).getFullYear() : "aujourd'hui"}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
