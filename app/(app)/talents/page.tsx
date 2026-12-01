import type { Metadata } from "next";
import Link from "next/link";
import { Info, MapPin, Users } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { peutVoirTalents } from "@/lib/regles/permissions";
import { REGLES_TALENTS } from "@/lib/regles/ordre-talents";
import { CONTRATS, DOMAINES } from "@/lib/constantes";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { styleBouton } from "@/components/ui/button";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { CarteGithub } from "@/components/post/carte-github";
import { TagsStack } from "@/components/post/tags";
import { BoutonMessage } from "@/components/messagerie/bouton-message";
import { cn, dateCourte, dateRelative, nomComplet } from "@/lib/utils";
import type { Talent, TriTalents } from "@/lib/types";

export const metadata: Metadata = { title: "Talents" };

const PAR_PAGE = 20;

type Recherche = {
  domaine?: string;
  contrat?: string;
  ville?: string;
  disponible_avant?: string;
  stack?: string;
  tri?: string;
  page?: string;
  selection?: string;
};

const pilule =
  "h-8 rounded-full border border-[#8c8c8c] bg-white px-3 text-sm font-medium text-texte-doux hover:bg-fond focus-visible:border-violet";

/**
 * Talents (équivalent de « Emplois » sur LinkedIn, pour les membres en poste qui recrutent) :
 * filtres PROFESSIONNELS en pilules en haut, liste de cartes à gauche, aperçu du profil
 * sélectionné à droite. Deux tris fixes et affichés. Aucune IA, aucune note.
 */
export default async function PageTalents({ searchParams }: { searchParams: Promise<Recherche> }) {
  const moi = await exigerProfil();
  const r = await searchParams;

  if (!peutVoirTalents(moi)) {
    return (
      <Card className="mx-auto max-w-[640px] space-y-3 p-6">
        <h1 className="text-xl font-medium">Talents</h1>
        <p className="text-sm text-texte-doux">
          La page Talents est réservée aux membres en poste qui ont activé « Je recrute » (alternance, stage, CDI).
          {moi.statut !== "en_poste" && " Ton statut actuel ne permet pas d'y accéder."}
        </p>
        {moi.statut === "en_poste" && (
          <Link href="/profil/modifier" className={styleBouton({ variante: "principal", taille: "sm" })}>
            Activer « Je recrute » sur mon profil
          </Link>
        )}
      </Card>
    );
  }

  const tri: TriTalents = r.tri === "recommandes" ? "recommandes" : "recents";
  const page = Math.max(0, Number.parseInt(r.page ?? "0", 10) || 0);
  const filtres: Record<string, string> = {};
  for (const cle of ["domaine", "contrat", "ville", "disponible_avant", "stack"] as const) {
    const v = r[cle]?.trim();
    if (v) filtres[cle] = v.slice(0, 80);
  }

  const supabase = await creerClientServeur();
  const { data } = await supabase.rpc("talents", {
    p_filtres: filtres,
    p_tri: tri,
    p_limite: PAR_PAGE + 1,
    p_decalage: page * PAR_PAGE,
  });
  const lignes = (data ?? []) as Talent[];
  const pageSuivante = lignes.length > PAR_PAGE;
  const talents = lignes.slice(0, PAR_PAGE);

  // Profil sélectionné (aperçu à droite) : par défaut le premier de la liste.
  const selection = talents.find((t) => t.id === r.selection) ?? talents[0] ?? null;

  let projetsSelection: { id: string; titre: string; github_url: string; stack: string[] }[] = [];
  let recosSelection: { id: string; message: string; pro: { prenom: string; nom: string; poste: string | null } | null }[] = [];
  let peutEcrire = false;
  if (selection) {
    const [proj, recos, ecrire] = await Promise.all([
      supabase
        .from("projets")
        .select("id, titre, github_url, stack")
        .eq("auteur_id", selection.id)
        .order("created_at", { ascending: false })
        .limit(2),
      supabase
        .from("portes")
        .select("id, message, pro:profils!portes_pro_id_fkey(prenom, nom, poste)")
        .eq("junior_id", selection.id)
        .eq("type", "recommandation")
        .eq("affichee", true)
        .order("repondu_at", { ascending: false })
        .limit(2),
      supabase.rpc("peut_ecrire", { a: moi.id, b: selection.id }),
    ]);
    projetsSelection = (proj.data ?? []) as typeof projetsSelection;
    recosSelection = (recos.data ?? []) as unknown as typeof recosSelection;
    peutEcrire = ecrire.data === true;
  }

  const lien = (changements: Record<string, string | null>) => {
    const params = new URLSearchParams({ ...filtres, tri });
    for (const [k, v] of Object.entries(changements)) {
      if (v === null) params.delete(k);
      else params.set(k, v);
    }
    return `/talents?${params.toString()}`;
  };

  return (
    <div className="space-y-3 px-0 sm:px-0">
      {/* Filtres en pilules (professionnels uniquement) */}
      <Card className="rounded-none border-x-0 p-3 sm:rounded-[16px] sm:border-x">
        <form method="get" className="flex flex-wrap items-center gap-2" aria-label="Filtres professionnels">
          <input type="hidden" name="tri" value={tri} />
          <label className="sr-only" htmlFor="f-domaine">Domaine</label>
          <select id="f-domaine" name="domaine" defaultValue={filtres.domaine ?? ""} className={pilule}>
            <option value="">Domaine</option>
            {DOMAINES.map((d) => (
              <option key={d.valeur} value={d.valeur}>{d.libelle}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-contrat">Contrat</label>
          <select id="f-contrat" name="contrat" defaultValue={filtres.contrat ?? ""} className={pilule}>
            <option value="">Contrat</option>
            {CONTRATS.map((c) => (
              <option key={c.valeur} value={c.valeur}>{c.libelle}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-ville">Ville</label>
          <input id="f-ville" name="ville" defaultValue={filtres.ville ?? ""} placeholder="Ville" className={cn(pilule, "w-32")} />
          <label className="sr-only" htmlFor="f-dispo">Disponible avant le</label>
          <input
            id="f-dispo"
            name="disponible_avant"
            type="date"
            defaultValue={filtres.disponible_avant ?? ""}
            title="Disponible avant le"
            className={pilule}
          />
          <label className="sr-only" htmlFor="f-stack">Stack</label>
          <input id="f-stack" name="stack" defaultValue={filtres.stack ?? ""} placeholder="Stack" className={cn(pilule, "w-32 font-mono")} />
          <button type="submit" className="h-8 rounded-full bg-vert-texte px-4 text-sm font-medium text-white hover:bg-[#063b30]">
            Filtrer
          </button>
          {Object.keys(filtres).length > 0 && (
            <Link href={`/talents?tri=${tri}`} className="text-sm font-medium text-texte-doux hover:underline">
              Réinitialiser
            </Link>
          )}
          <span className="mx-1 hidden h-6 w-px bg-bordure sm:block" aria-hidden />
          <nav aria-label="Tri" className="flex gap-1">
            {(
              [
                { v: "recents", l: "Plus récents" },
                { v: "recommandes", l: "Plus recommandés" },
              ] as const
            ).map((o) => (
              <Link
                key={o.v}
                href={lien({ tri: o.v, page: null, selection: null })}
                aria-current={tri === o.v ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-full px-3 text-sm font-medium",
                  tri === o.v ? "bg-vert-texte text-white" : "border border-[#8c8c8c] text-texte-doux hover:bg-fond",
                )}
              >
                {o.l}
              </Link>
            ))}
          </nav>
        </form>
      </Card>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        {/* Liste à gauche */}
        <Card className="overflow-hidden rounded-none border-x-0 sm:rounded-[16px] sm:border-x">
          <div className="border-b border-bordure px-4 py-3">
            <h1 className="text-base font-medium">Juniors qui cherchent une alternance</h1>
            <p className="text-xs text-texte-doux">
              {tri === "recents" ? REGLES_TALENTS.recents : REGLES_TALENTS.recommandes}{" "}
              <Link href="/comment-ca-marche#talents" className="inline-flex items-center gap-0.5 text-violet-texte underline">
                <Info className="h-3 w-3" aria-hidden />
                Comment cette liste est ordonnée
              </Link>
            </p>
          </div>

          {talents.length === 0 && (
            <div className="space-y-2 p-8 text-center">
              <Users className="mx-auto h-10 w-10 text-violet" aria-hidden />
              <p className="text-sm text-texte-doux">Aucun junior ne correspond à ces filtres. Élargis ta recherche.</p>
            </div>
          )}

          <ul className="divide-y divide-bordure">
            {talents.map((t) => {
              const actif = selection?.id === t.id;
              return (
                <li key={t.id}>
                  <Link
                    href={lien({ selection: t.id, page: page > 0 ? String(page) : null })}
                    scroll={false}
                    aria-current={actif ? "true" : undefined}
                    className={cn(
                      "flex gap-3 border-l-4 px-4 py-3 hover:bg-fond",
                      actif ? "border-vert bg-vert-clair/40" : "border-transparent",
                    )}
                  >
                    <Avatar prenom={t.prenom} nom={t.nom} githubPseudo={t.github_pseudo} statut="en_recherche" />
                    <div className="min-w-0 flex-1">
                      <p className={cn("font-medium", actif && "text-vert-texte")}>{nomComplet(t)}</p>
                      {t.titre && <p className="truncate text-sm text-texte">{t.titre}</p>}
                      <p className="truncate text-xs text-texte-doux">{[t.ville, t.ecole_nom].filter(Boolean).join(" · ")}</p>
                      {/* Éléments du tri, affichés tels quels */}
                      <p className="mt-1 text-xs text-texte-doux">
                        <span className={cn(tri === "recommandes" && "font-medium text-corail-texte")}>
                          {t.nb_recommandations} recommandation{t.nb_recommandations > 1 ? "s" : ""} affichée{t.nb_recommandations > 1 ? "s" : ""}
                        </span>
                        {" · "}
                        <span className={cn(tri === "recents" && "font-medium text-violet-texte")}>
                          actif {dateRelative(t.derniere_activite_at)}
                        </span>
                        {" · "}inscrit le {dateCourte(t.created_at)}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {(page > 0 || pageSuivante) && (
            <nav aria-label="Pagination" className="flex items-center justify-between border-t border-bordure px-4 py-3">
              {page > 0 ? (
                <Link href={lien({ page: page - 1 > 0 ? String(page - 1) : null, selection: null })} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                  Précédent
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs text-texte-doux">Page {page + 1}</span>
              {pageSuivante ? (
                <Link href={lien({ page: String(page + 1), selection: null })} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                  Voir plus
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </Card>

        {/* Aperçu du profil sélectionné à droite */}
        {selection && (
          <Card className="h-fit overflow-hidden rounded-none border-x-0 sm:rounded-[16px] sm:border-x lg:sticky lg:top-[68px]">
            <div className="h-16 bg-violet-clair" aria-hidden />
            <div className="space-y-4 px-5 pb-5">
              <div className="-mt-10 flex items-end justify-between gap-3">
                <Avatar prenom={selection.prenom} nom={selection.nom} githubPseudo={selection.github_pseudo} statut="en_recherche" taille="lg" />
                <div className="flex gap-2 pb-1">
                  <BoutonMessage destId={selection.id} peutEcrire={peutEcrire} />
                  <Link href={`/in/${selection.pseudo}`} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                    Voir le profil
                  </Link>
                </div>
              </div>
              <div>
                <h2 className="text-xl font-medium">{nomComplet(selection)}</h2>
                {selection.titre && <p className="text-sm">{selection.titre}</p>}
                <p className="mt-1 flex items-center gap-1 text-xs text-texte-doux">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {[selection.ville, selection.ecole_nom].filter(Boolean).join(" · ") || "Ville non renseignée"}
                </p>
                <div className="mt-2">
                  <BadgesMembre membre={{ statut: "en_recherche", pro_verifie: false, recrute: false, poste: null }} />
                </div>
              </div>

              {/* Encadré « Ouvert à » */}
              <div className="rounded-[12px] bg-vert-clair p-3 text-sm text-vert-texte">
                <p className="font-medium">Ouvert à</p>
                <p>
                  {selection.recherche_contrats.map((c) => CONTRATS.find((x) => x.valeur === c)?.libelle ?? c).join(", ") || "Non précisé"}
                  {selection.domaines.length > 0 &&
                    ` · ${selection.domaines.map((d) => DOMAINES.find((x) => x.valeur === d)?.libelle ?? d).join(", ")}`}
                </p>
                {selection.disponibilite && <p className="text-xs">Disponible à partir du {dateCourte(selection.disponibilite)}</p>}
              </div>

              {selection.competences.length > 0 && (
                <section>
                  <h3 className="mb-1.5 text-sm font-medium">Compétences</h3>
                  <TagsStack stack={selection.competences.slice(0, 12)} />
                </section>
              )}

              {projetsSelection.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-medium">Derniers projets</h3>
                  {projetsSelection.map((p) => (
                    <div key={p.id} className="space-y-1">
                      <Link href={`/projet/${p.id}`} className="text-sm font-medium hover:underline">{p.titre}</Link>
                      <CarteGithub url={p.github_url} compacte />
                    </div>
                  ))}
                </section>
              )}

              <section>
                <h3 className="mb-1.5 text-sm font-medium">Recommandations affichées ({selection.nb_recommandations})</h3>
                {recosSelection.length === 0 ? (
                  <p className="text-xs text-texte-doux">Pas encore de recommandation affichée.</p>
                ) : (
                  <ul className="space-y-2">
                    {recosSelection.map((reco) => (
                      <li key={reco.id} className="rounded-[12px] bg-corail-clair p-3 text-sm text-corail-texte">
                        <p className="whitespace-pre-wrap">« {reco.message} »</p>
                        {reco.pro && (
                          <p className="mt-1 text-xs">
                            {reco.pro.prenom} {reco.pro.nom.charAt(0)}.{reco.pro.poste ? ` · ${reco.pro.poste}` : ""}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <p className="border-t border-bordure pt-3 text-xs text-texte-doux">
                <Badge couleur="gris" className="mr-1">Sans IA</Badge>
                Aucune note ni classement automatique : c&apos;est toi qui décides.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
