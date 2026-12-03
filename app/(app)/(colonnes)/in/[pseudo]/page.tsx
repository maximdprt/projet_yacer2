import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, FolderGit2, Globe, Settings } from "lucide-react";
import { getMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";
import { Avatar } from "@/components/avatar";
import { BadgeEleveVerifie, BadgeRecruteur, CleReco, NomAvecBadges } from "@/components/badges";
import { ProgressionEtoile } from "@/components/progression-etoile";
import { OngletsCapsule } from "@/components/onglets-capsule";
import { ActionsProfil, MenuProfil } from "@/components/profil/actions-profil";
import { GrilleProjets } from "@/components/profil/grille-projets";
import { DepotsGithub } from "@/components/profil/depots-github";
import { BoutonPartagerProfil } from "@/components/profil/bouton-partager-profil";
import { LienCv } from "@/components/profil/lien-cv";
import { VueProfil } from "@/components/profil/vue-profil";
import { dateCourte, moisCourt, phraseRecherche } from "@/lib/format";
import { CONNEXION_ACTIVE } from "@/lib/demo";
import { COLONNES_AUTEUR, COLONNES_PROFIL, type Auteur, type PostDetail, type Profil } from "@/lib/types";

type Parametres = { params: Promise<{ pseudo: string }>; searchParams: Promise<{ onglet?: string }> };

export async function generateMetadata({ params }: Parametres): Promise<Metadata> {
  const { pseudo } = await params;
  return { title: `@${pseudo}` };
}

/** Profil d'un membre (section 5.8) : portfolio, recommandations, projets, GitHub, expériences. */
export default async function PageProfil({ params, searchParams }: Parametres) {
  const [{ pseudo }, { onglet = "projets" }] = await Promise.all([params, searchParams]);
  const supabase = await creerClientServeur();
  const [{ data }, moi] = await Promise.all([supabase.from("profils").select(COLONNES_PROFIL).eq("pseudo", pseudo).maybeSingle(), getMoi()]);
  if (!data) notFound();
  const p = data as unknown as Profil;
  const estMoi = moi?.id === p.id;

  const [ecole, entreprise, nbAbonnes, nbAbonnements, abonnement, maReco, blocage, posts, experiences, recos, noms] = await Promise.all([
    p.ecole_id ? supabase.from("ecoles").select("nom, slug").eq("id", p.ecole_id).maybeSingle() : Promise.resolve({ data: null }),
    p.entreprise_id ? supabase.from("entreprises").select("nom, slug, logo_url").eq("id", p.entreprise_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("abonnements").select("suiveur_id", { count: "exact", head: true }).eq("suivi_id", p.id),
    supabase.from("abonnements").select("suivi_id", { count: "exact", head: true }).eq("suiveur_id", p.id),
    moi && !estMoi ? supabase.from("abonnements").select("cloche").eq("suiveur_id", moi.id).eq("suivi_id", p.id).maybeSingle() : Promise.resolve({ data: null }),
    moi && !estMoi ? supabase.from("recommandations").select("id").eq("auteur_id", moi.id).eq("cible_id", p.id).maybeSingle() : Promise.resolve({ data: null }),
    moi && !estMoi ? supabase.from("blocages").select("auteur_id").eq("auteur_id", moi.id).eq("cible_id", p.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("posts_details").select("*").eq("auteur_id", p.id).order("created_at", { ascending: false }).limit(40),
    supabase.from("experiences").select("*").eq("profil_id", p.id).order("debut", { ascending: false }),
    supabase
      .from("recommandations")
      .select(`id, message, secteur, compte, created_at, auteur:profils!recommandations_auteur_id_fkey(${COLONNES_AUTEUR})`)
      .eq("cible_id", p.id)
      .order("created_at", { ascending: false })
      .limit(50),
    getNomsSecteurs(),
  ]);

  const lieu = p.commune_nom ? `${p.commune_nom}${p.departement ? ` (${p.departement})` : ""}` : null;
  const ligneRecherche = [lieu, p.statut === "etudiant" && p.recherche_contrats.length ? `mobile ${p.mobilite_km} km` : null, p.statut === "etudiant" ? phraseRecherche(p.recherche_contrats, p.disponibilite) : null]
    .filter(Boolean)
    .join(" · ");
  const listePosts = (posts.data as PostDetail[]) ?? [];
  const listeRecos = (recos.data as unknown as { id: string; message: string | null; secteur: string | null; compte: boolean; created_at: string; auteur: Auteur }[]) ?? [];
  const parSecteur = Object.entries(p.recos_par_secteur ?? {}).sort((a, b) => b[1] - a[1]);
  const base = `/in/${p.pseudo}`;

  return (
    <>
      {moi && !estMoi && <VueProfil profilId={p.id} recruteur={!!moi.entreprise_id} />}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur">
        <h1 className="font-mono text-[15px] font-medium">@{p.pseudo}</h1>
        {estMoi ? (
          <Link href="/reglages" aria-label="Réglages" className="-mr-2 flex size-11 items-center justify-center rounded-full hover:bg-gris-100">
            <Settings className="size-5" aria-hidden />
          </Link>
        ) : (
          moi && <MenuProfil profil={{ id: p.id, prenom: p.prenom, pseudo: p.pseudo }} bloque={!!blocage.data} />
        )}
      </header>
      {estMoi && !CONNEXION_ACTIVE && (
        <Link
          href="/reglages#compte-demo"
          className="flex min-h-11 items-center justify-between gap-3 border-b border-border bg-gris-50 px-4 text-[13px] text-gris-600 md:mt-3 md:rounded-xl md:border"
        >
          <span>Démo : tu explores Sezam avec le compte de {p.prenom}.</span>
          <span className="shrink-0 font-semibold text-noir">Changer de compte →</span>
        </Link>
      )}

      <section className="bg-white px-4 pb-4 pt-5 md:mt-3 md:rounded-xl md:border md:border-border">
        <div className="flex items-start gap-4">
          <Avatar profil={p} taille={84} />
          <div className="min-w-0 flex-1 pt-1">
            <h2 className="text-[20px] font-semibold leading-tight">
              <NomAvecBadges prenom={p.prenom} nom={p.nom} verifie={p.eleve_verifie} etoile={p.etoile} />
            </h2>
            {p.accroche && <p className="mt-1 text-[14px] leading-snug text-gris-600">{p.accroche}</p>}
          </div>
        </div>

        <div className="mt-4 space-y-1 text-[13.5px] text-gris-600">
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {p.titre && <span className="text-noir">{p.titre}</span>}
            {ecole.data && (
              <>
                <span aria-hidden>·</span>
                <Link href={`/ecoles/${ecole.data.slug}`} className="hover:underline">
                  {ecole.data.nom}
                </Link>
              </>
            )}
            {p.eleve_verifie && <BadgeEleveVerifie />}
            {entreprise.data && (
              <>
                <span aria-hidden>·</span>
                <Link href={`/e/${entreprise.data.slug}`} className="font-medium text-noir hover:underline">
                  {entreprise.data.nom}
                </Link>
                <BadgeRecruteur />
              </>
            )}
          </p>
          {ligneRecherche && <p>{ligneRecherche}</p>}
        </div>

        <dl className="mt-4 flex gap-6 text-[13px]">
          <div>
            <dd className="text-[17px] font-semibold">{nbAbonnes.count ?? 0}</dd>
            <dt className="text-gris-500">abonnés</dt>
          </div>
          <div>
            <dd className="text-[17px] font-semibold">{nbAbonnements.count ?? 0}</dd>
            <dt className="text-gris-500">abonnements</dt>
          </div>
          <div>
            <dd className="flex items-center gap-1 text-[17px] font-semibold" data-testid="nb-recos">
              <CleReco /> {p.nb_recos.toLocaleString("fr-FR")}
            </dd>
            <dt className="text-gris-500">recommandations</dt>
          </div>
        </dl>
        {p.type === "membre" && (
          <div className="mt-3">
            <ProgressionEtoile nbRecos={p.nb_recos} etoile={p.etoile} />
          </div>
        )}

        <div className="mt-4">
          {estMoi ? (
            <div className="grid grid-cols-2 gap-2">
              <Link href="/profil/modifier" className="flex h-11 items-center justify-center rounded-full bg-noir text-[14px] font-semibold text-white hover:bg-noir/85">
                Modifier le profil
              </Link>
              <BoutonPartagerProfil pseudo={p.pseudo} prenom={p.prenom} />
            </div>
          ) : moi ? (
            <ActionsProfil
              profil={{ id: p.id, prenom: p.prenom, pseudo: p.pseudo }}
              abonne={!!abonnement.data}
              cloche={!!abonnement.data?.cloche}
              recommande={!!maReco.data}
              peutRecommander={p.type === "membre"}
            />
          ) : (
            <Link href="/connexion" className="flex h-11 items-center justify-center rounded-full bg-noir text-[14px] font-semibold text-white">
              Se connecter pour s&apos;abonner
            </Link>
          )}
        </div>

        {(p.github_pseudo || p.cv_url || p.portfolio_url) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {p.github_pseudo && (
              <a href={`https://github.com/${p.github_pseudo}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-noir px-3.5 font-mono text-[12.5px] text-white">
                <FolderGit2 className="size-4" aria-hidden /> {p.github_pseudo}
              </a>
            )}
            {p.cv_url && <LienCv url={p.cv_url} />}
            {!p.cv_url && estMoi && (
              <Link href="/profil/modifier#cv" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-gris-400 px-3.5 text-[13px] text-gris-600">
                <FileText className="size-4" aria-hidden /> Ajouter mon CV
              </Link>
            )}
            {p.portfolio_url && (
              <a href={p.portfolio_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium">
                <Globe className="size-4" aria-hidden /> Portfolio
              </a>
            )}
          </div>
        )}
      </section>

      <div className="sticky top-14 z-20 border-b border-border bg-white px-4 py-3 md:mt-3 md:rounded-xl md:border">
        <OngletsCapsule
          onglets={[
            { href: `${base}?onglet=projets`, libelle: "Projets", actif: onglet === "projets" },
            { href: `${base}?onglet=github`, libelle: "GitHub", actif: onglet === "github" },
            { href: `${base}?onglet=experiences`, libelle: "Expériences", actif: onglet === "experiences" },
            { href: `${base}?onglet=recos`, libelle: "Recos", actif: onglet === "recos" },
          ]}
        />
      </div>

      <div className="bg-white md:mt-3 md:rounded-xl md:border md:border-border">
        {onglet === "github" ? (
          <DepotsGithub pseudo={p.github_pseudo} demo={p.demo} />
        ) : onglet === "experiences" ? (
          <ul className="divide-y divide-border">
            {(experiences.data ?? []).length === 0 && <li className="px-4 py-12 text-center text-[14px] text-gris-500">Aucune expérience pour l&apos;instant.</li>}
            {(experiences.data ?? []).map((x) => (
              <li key={x.id} className="flex gap-3 px-4 py-4">
                <Avatar profil={{ id: x.id, nom: x.entreprise }} taille={44} carre />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold">{x.poste}</p>
                  <p className="text-[13.5px]">
                    {x.entreprise}
                    {x.ville ? ` · ${x.ville}` : ""}
                  </p>
                  <p className="text-[12.5px] text-gris-500">
                    {moisCourt(x.debut)} – {x.fin ? moisCourt(x.fin) : "aujourd'hui"}
                  </p>
                  {x.description && <p className="mt-1.5 text-[13.5px] text-gris-600">{x.description}</p>}
                  {x.technologies?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {x.technologies.map((t: string) => (
                        <span key={t} className="rounded-md bg-gris-100 px-2 py-0.5 font-mono text-[11.5px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : onglet === "recos" ? (
          <div className="px-4 py-4">
            {parSecteur.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {parSecteur.map(([code, n]) => (
                  <span key={code} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[13px]">
                    <CleReco className="size-3.5" /> <strong>{n}</strong> en {noms[code] ?? code}
                  </span>
                ))}
              </div>
            )}
            {listeRecos.length === 0 && <p className="py-10 text-center text-[14px] text-gris-500">Aucune recommandation pour l&apos;instant.</p>}
            <ul className="space-y-4">
              {listeRecos.map((r) => (
                <li key={r.id} className="flex gap-3">
                  <Link href={`/in/${r.auteur.pseudo}`}>
                    <Avatar profil={r.auteur} taille={40} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px]">
                      <Link href={`/in/${r.auteur.pseudo}`} className="font-semibold hover:underline">
                        {r.auteur.prenom} {r.auteur.nom}
                      </Link>{" "}
                      <span className="text-gris-500">· {r.auteur.titre}</span>
                    </p>
                    {r.message && <p className="mt-1 rounded-2xl bg-gris-100 px-3 py-2 text-[14px]">« {r.message} »</p>}
                    <p className="mt-1 flex items-center gap-1 text-[12px] text-gris-500">
                      <CleReco className="size-3" /> {r.secteur ? noms[r.secteur] : "Recommandation"} · {dateCourte(r.created_at)}
                      {!r.compte && " · compte quand l'auteur sera actif"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <GrilleProjets posts={listePosts} nomsSecteurs={noms} auteurId={p.id} estMoi={estMoi} />
        )}
      </div>
    </>
  );
}
