import type { Metadata } from "next";
import Link from "next/link";
import { FolderGit2, Globe, MapPin, Scale, X } from "lucide-react";
import { z } from "zod";
import { getEspaceEntreprise } from "@/lib/entreprise";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";
import { ilYA, urlMedia } from "@/lib/format";
import { Avatar } from "@/components/avatar";
import { CleReco, NomAvecBadges } from "@/components/badges";
import { PastilleStatut, Raisons, TitreEspace } from "@/components/entreprise/pastilles-entreprise";
import { ActionsCandidat, BoutonMessage, SelecteurOffre } from "@/components/entreprise/boutons-entreprise";
import type { Media, StatutCandidature } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Candidatures" };

type Classement = { candidature_id: string; membre_id: string; rang: number; raisons: string[]; distance_km: number | null };
type Candidature = { id: string; membre_id: string; statut: StatutCandidature; message: string | null; created_at: string };
type Candidat = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  avatar_url: string | null;
  titre: string | null;
  accroche: string | null;
  commune_nom: string | null;
  eleve_verifie: boolean;
  etoile: boolean;
  nb_recos: number;
  recos_par_secteur: Record<string, number>;
  github_pseudo: string | null;
  portfolio_url: string | null;
  cv_url: string | null;
  ecoles: { nom: string } | null;
};
type Projet = { id: string; texte: string; secteur: string | null; github_url: string | null; nb_recos: number; medias: Media[] };

/**
 * Candidatures d'une offre (section 7.1) : 4 chiffres, tableau trié par « les plus adaptées »
 * (règles publiques de la section 6), et panneau du candidat sélectionné. Le recruteur décide seul.
 */
export default async function PageCandidatures({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const espace = await getEspaceEntreprise();
  if (!espace) return null;
  const params = await searchParams;
  const supabase = await creerClientServeur();
  const noms = await getNomsSecteurs();

  const { data: offresData } = await supabase
    .from("offres")
    .select("id, titre, statut, secteur, created_at")
    .eq("entreprise_id", espace.entreprise.id)
    .order("created_at", { ascending: false });
  const offres = (offresData as { id: string; titre: string; statut: string; secteur: string | null }[]) ?? [];

  if (!offres.length) {
    return (
      <>
        <TitreEspace titre="Candidatures" />
        <div className="rounded-2xl border border-border bg-white px-6 py-14 text-center">
          <p className="text-[16px] font-semibold">Pas encore d&apos;offre</p>
          <p className="mt-1 text-[14px] text-gris-500">Publiez une offre pour recevoir des candidatures.</p>
          <Link href="/entreprise/offres/nouvelle" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
            Publier une offre
          </Link>
        </div>
      </>
    );
  }

  const demandee = typeof params.offre === "string" ? params.offre : null;
  const offre = offres.find((o) => o.id === demandee) ?? offres.find((o) => o.statut === "ouverte") ?? offres[0];
  const candidatDemande = typeof params.candidat === "string" && z.uuid().safeParse(params.candidat).success ? params.candidat : null;

  const [stats, classement, candidaturesData] = await Promise.all([
    supabase.rpc("stats_offre", { p_offre: offre.id }),
    supabase.rpc("classer_candidats", { p_offre: offre.id }),
    supabase.from("candidatures").select("id, membre_id, statut, message, created_at").eq("offre_id", offre.id),
  ]);
  const s = (stats.data as { nouvelles: number; contactees: number; entretiens: number; retenues: number; total: number }[] | null)?.[0];
  const rangs = (classement.data as Classement[] | null) ?? [];
  const candidatures = new Map(((candidaturesData.data as Candidature[] | null) ?? []).map((c) => [c.id, c]));

  const ids = rangs.map((r) => r.membre_id);
  const { data: profilsData } = ids.length
    ? await supabase
        .from("profils")
        .select(
          "id, pseudo, prenom, nom, avatar_url, titre, accroche, commune_nom, eleve_verifie, etoile, nb_recos, recos_par_secteur, github_pseudo, portfolio_url, cv_url, ecoles!profils_ecole_id_fkey(nom)",
        )
        .in("id", ids)
    : { data: [] };
  const profils = new Map(((profilsData as unknown as Candidat[]) ?? []).map((p) => [p.id, p]));

  const lignes = rangs
    .map((r) => ({ ...r, candidature: candidatures.get(r.candidature_id), profil: profils.get(r.membre_id) }))
    .filter((l): l is typeof l & { candidature: Candidature; profil: Candidat } => !!l.candidature && !!l.profil);

  const selection = lignes.find((l) => l.membre_id === candidatDemande) ?? null;
  let projets: Projet[] = [];
  if (selection) {
    const { data } = await supabase
      .from("posts_details")
      .select("id, texte, secteur, github_url, nb_recos, medias")
      .eq("auteur_id", selection.membre_id)
      .order("created_at", { ascending: false })
      .limit(4);
    projets = (data as Projet[]) ?? [];
  }

  const lien = (membre?: string) => `/entreprise/candidatures?offre=${offre.id}${membre ? `&candidat=${membre}` : ""}`;
  const recosSecteur = (p: Candidat) => (offre.secteur ? (p.recos_par_secteur?.[offre.secteur] ?? 0) : 0);

  return (
    <>
      <TitreEspace titre="Candidatures" actions={<SelecteurOffre offres={offres} actuelle={offre.id} />} />

      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { cle: "Nouvelles", n: s?.nouvelles ?? 0 },
          { cle: "Contactées", n: s?.contactees ?? 0 },
          { cle: "Entretiens", n: s?.entretiens ?? 0 },
          { cle: "Retenues", n: s?.retenues ?? 0, fort: true },
        ].map(({ cle, n, fort }) => (
          <div key={cle} className={cn("rounded-2xl border p-4", fort ? "border-noir bg-noir" : "border-border bg-white")}>
            <dt className={cn("text-[13px]", fort ? "text-white/70" : "text-gris-500")}>{cle}</dt>
            <dd className={cn("mt-1 text-[28px] font-semibold leading-none", fort && "text-accent")}>{n}</dd>
          </div>
        ))}
      </dl>

      <div className={cn("grid gap-5", selection && "xl:grid-cols-[minmax(0,1fr)_380px]")}>
        <section aria-labelledby="titre-liste" className="min-w-0 rounded-2xl border border-border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 id="titre-liste" className="text-[15px] font-semibold">
              Les plus adaptées <span className="font-normal text-gris-500">· {lignes.length} candidature{lignes.length > 1 ? "s" : ""}</span>
            </h2>
            <p className="flex items-center gap-1.5 text-[12px] text-gris-500">
              <Scale className="size-3.5" aria-hidden />
              Ordre calculé avec des règles publiques. C&apos;est vous qui décidez.{" "}
              <Link href="/comment-ca-marche" className="underline underline-offset-2 hover:text-noir">
                Comment ça marche
              </Link>
            </p>
          </div>

          {lignes.length === 0 ? (
            <p className="px-6 py-14 text-center text-[14px] text-gris-500">Aucune candidature pour cette offre pour l&apos;instant.</p>
          ) : (
            <>
              {/* Ordinateur : tableau */}
              <table className="hidden w-full text-left text-[13px] md:table">
                <thead className="text-[12px] text-gris-500">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-4 py-2.5 font-medium">Candidat</th>
                    <th scope="col" className="px-2 py-2.5 font-medium">Pourquoi en tête</th>
                    <th scope="col" className="px-2 py-2.5 font-medium">Recos</th>
                    <th scope="col" className="px-2 py-2.5 font-medium">Statut</th>
                    <th scope="col" className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((l) => (
                    <tr key={l.candidature_id} className={cn("border-b border-border last:border-0", l.membre_id === candidatDemande && "bg-gris-50")}>
                      <td className="px-4 py-3">
                        <Link href={lien(l.membre_id)} scroll={false} className="flex items-center gap-3">
                          <span className="w-5 shrink-0 font-mono text-[12px] text-gris-400">{l.rang}</span>
                          <Avatar profil={l.profil} taille={36} />
                          <span className="min-w-0">
                            <NomAvecBadges prenom={l.profil.prenom} nom={l.profil.nom} verifie={l.profil.eleve_verifie} etoile={l.profil.etoile} className="font-semibold" />
                            <span className="block truncate text-[12px] text-gris-500">
                              {[l.profil.ecoles?.nom, l.profil.commune_nom].filter(Boolean).join(" · ") || l.profil.titre}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="max-w-[260px] px-2 py-3">
                        <Raisons raisons={l.raisons} />
                      </td>
                      <td className="px-2 py-3">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <CleReco className="size-3.5" /> {l.profil.nb_recos.toLocaleString("fr-FR")}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        <PastilleStatut statut={l.candidature.statut} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Link href={lien(l.membre_id)} scroll={false} className="inline-flex h-9 items-center rounded-full border border-border px-3.5 text-[13px] font-medium hover:border-noir">
                            Profil
                          </Link>
                          <BoutonMessage membreId={l.membre_id} compact />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Téléphone : cartes */}
              <ul className="divide-y divide-border md:hidden">
                {lignes.map((l) => (
                  <li key={l.candidature_id}>
                    <Link href={lien(l.membre_id)} scroll={false} className={cn("block px-4 py-3", l.membre_id === candidatDemande && "bg-gris-50")}>
                      <div className="flex items-center gap-3">
                        <Avatar profil={l.profil} taille={40} />
                        <div className="min-w-0 flex-1">
                          <NomAvecBadges prenom={l.profil.prenom} nom={l.profil.nom} verifie={l.profil.eleve_verifie} etoile={l.profil.etoile} className="text-[14px] font-semibold" />
                          <p className="truncate text-[12px] text-gris-500">{[l.profil.ecoles?.nom, l.profil.commune_nom].filter(Boolean).join(" · ")}</p>
                        </div>
                        <PastilleStatut statut={l.candidature.statut} />
                      </div>
                      <Raisons raisons={l.raisons} className="mt-2" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {selection && (
          <aside aria-label={`Candidature de ${selection.profil.prenom} ${selection.profil.nom}`} className="max-xl:order-first xl:sticky xl:top-20 xl:self-start">
            <div className="rounded-2xl border border-border bg-white p-5">
              <div className="flex items-start gap-3">
                <Avatar profil={selection.profil} taille={56} />
                <div className="min-w-0 flex-1">
                  <NomAvecBadges
                    prenom={selection.profil.prenom}
                    nom={selection.profil.nom}
                    verifie={selection.profil.eleve_verifie}
                    etoile={selection.profil.etoile}
                    className="text-[16px] font-semibold"
                  />
                  <p className="font-mono text-[12px] text-gris-500">@{selection.profil.pseudo}</p>
                  <p className="mt-0.5 text-[13px] text-gris-600">{selection.profil.titre}</p>
                </div>
                <Link href={lien()} scroll={false} aria-label="Fermer le panneau" className="-mr-2 -mt-2 flex size-10 items-center justify-center rounded-full hover:bg-gris-100">
                  <X className="size-5" aria-hidden />
                </Link>
              </div>

              {selection.profil.accroche && <p className="mt-3 whitespace-pre-wrap text-[14px]">{selection.profil.accroche}</p>}

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-gris-50 p-3 text-[13px]">
                <div>
                  <dt className="text-gris-500">Recommandations</dt>
                  <dd className="mt-0.5 flex items-center gap-1 text-[16px] font-semibold">
                    <CleReco className="size-3.5" /> {selection.profil.nb_recos.toLocaleString("fr-FR")}
                  </dd>
                  {offre.secteur && (
                    <dd className="text-[12px] text-gris-500">
                      dont {recosSecteur(selection.profil)} en {noms[offre.secteur] ?? offre.secteur}
                    </dd>
                  )}
                </div>
                <div>
                  <dt className="text-gris-500">Distance</dt>
                  <dd className="mt-0.5 flex items-center gap-1 text-[16px] font-semibold">
                    <MapPin className="size-3.5" aria-hidden />
                    {selection.distance_km === null ? "—" : selection.distance_km < 1 ? "< 1 km" : `${Math.round(selection.distance_km)} km`}
                  </dd>
                  <dd className="text-[12px] text-gris-500">{selection.profil.commune_nom ?? "Ville non renseignée"}</dd>
                </div>
              </dl>

              <div className="mt-3">
                <p className="mb-1.5 text-[12px] font-medium text-gris-500">Pourquoi en tête</p>
                <Raisons raisons={selection.raisons} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {selection.profil.github_pseudo && (
                  <a
                    href={`https://github.com/${selection.profil.github_pseudo}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-noir px-3 font-mono text-[12px] text-white hover:bg-noir/85"
                  >
                    <FolderGit2 className="size-3.5" aria-hidden /> {selection.profil.github_pseudo}
                  </a>
                )}
                {selection.profil.portfolio_url && (
                  <a
                    href={selection.profil.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12px] font-medium hover:border-noir"
                  >
                    <Globe className="size-3.5" aria-hidden /> Portfolio
                  </a>
                )}
                <Link href={`/in/${selection.profil.pseudo}`} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[12px] font-medium hover:border-noir">
                  Voir le profil complet
                </Link>
              </div>

              <div className="mt-4 rounded-xl border border-border p-3">
                <p className="text-[12px] font-medium text-gris-500">Message joint · il y a {ilYA(selection.candidature.created_at)}</p>
                <p className="mt-1 whitespace-pre-wrap text-[14px]">{selection.candidature.message || "Pas de message joint."}</p>
              </div>

              {projets.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[12px] font-medium text-gris-500">Projets</p>
                  <ul className="grid grid-cols-2 gap-2">
                    {projets.map((p) => {
                      const m = p.medias[0];
                      const image = m ? urlMedia(m.type === "video" ? m.couverture : m.chemin) : null;
                      return (
                        <li key={p.id}>
                          <Link href={`/regarder/${p.id}?depuis=profil&auteur=${selection.membre_id}`} className="block overflow-hidden rounded-xl border border-border hover:border-noir">
                            <span className="block aspect-[4/3] bg-gris-100">
                              {image && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={image} alt="" className="size-full object-cover" loading="lazy" />
                              )}
                            </span>
                            <span className="line-clamp-2 px-2 py-1.5 text-[12px] leading-snug">{p.texte}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="mt-5 border-t border-border pt-4">
                <ActionsCandidat
                  key={`${selection.candidature_id}-${selection.candidature.statut}`}
                  candidatureId={selection.candidature_id}
                  membreId={selection.membre_id}
                  statut={selection.candidature.statut}
                  cvUrl={selection.profil.cv_url}
                />
              </div>
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
