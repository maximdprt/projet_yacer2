import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs, getSecteurs } from "@/lib/donnees";
import { OngletsCapsule } from "@/components/onglets-capsule";
import { TuilesSecteurs } from "@/components/explorer/tuiles-secteurs";
import { RegleLieu } from "@/components/explorer/regle-lieu";
import { CarteTalent, GrilleExplorer, LigneOrganisation, LigneTalent } from "@/components/explorer/listes";
import { COLONNES_AUTEUR, type Auteur, type Ecole, type PostDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Explorer" };

type Onglet = "talents" | "projets" | "entreprises" | "ecoles";
const ONGLETS: { valeur: Onglet; libelle: string }[] = [
  { valeur: "talents", libelle: "Talents" },
  { valeur: "projets", libelle: "Projets" },
  { valeur: "entreprises", libelle: "Entreprises" },
  { valeur: "ecoles", libelle: "Écoles" },
];
type EntrepriseRecrute = { id: string; slug: string; nom: string; logo_url: string | null; nb_offres: number; villes: string[] };

/** Nombre de projets (posts avec média) par secteur, pour les tuiles. */
async function compterParSecteur(supabase: Awaited<ReturnType<typeof creerClientServeur>>): Promise<Record<string, number>> {
  const { data } = await supabase.from("medias").select("post_id, posts!inner(secteur)").eq("ordre", 0).limit(5000);
  const comptes: Record<string, number> = {};
  for (const ligne of (data as unknown as { posts: { secteur: string | null } | null }[] | null) ?? []) {
    const s = ligne.posts?.secteur;
    if (s) comptes[s] = (comptes[s] ?? 0) + 1;
  }
  return comptes;
}

/** Mots de la recherche, sans les caractères qui ont un sens dans les filtres de l'API. */
function motsRecherche(q: string): string[] {
  return q
    .replace(/[%_,()*\\:."'`]/g, " ")
    .split(/\s+/)
    .filter((m) => m.length >= 2)
    .slice(0, 4);
}

/**
 * Explorer (section 5.5) : une grande recherche, des onglets Talents | Projets | Entreprises | Écoles,
 * les 8 secteurs (liste filtrée puis vue plein écran), les talents près de toi et les entreprises qui recrutent.
 */
export default async function PageExplorer({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const moi = await exigerMoi();
  const p = await searchParams;
  const texte = (cle: string) => (typeof p[cle] === "string" ? (p[cle] as string).trim() : "");
  const q = texte("q").slice(0, 80);
  const ongletChoisi = ONGLETS.find((o) => o.valeur === texte("onglet"))?.valeur ?? null;
  const onglet: Onglet | null = q && !ongletChoisi ? "talents" : ongletChoisi;
  const secteur = texte("secteur") || null;
  const supabase = await creerClientServeur();
  const [secteurs, nomsSecteurs] = await Promise.all([getSecteurs(), getNomsSecteurs()]);

  const lienOnglet = (o: Onglet) => `/explorer?${new URLSearchParams({ onglet: o, ...(q ? { q } : {}) })}`;

  // ---------------------------------------------------------------------------
  // Vue « un secteur » : les projets du secteur (puis la vue plein écran).
  // ---------------------------------------------------------------------------
  if (secteur && nomsSecteurs[secteur]) {
    const { data } = await supabase
      .rpc("posts_filtres", { p_secteurs: [secteur], p_avec_media: true })
      .order("created_at", { ascending: false })
      .limit(40);
    const posts = (data as PostDetail[] | null) ?? [];
    return (
      <>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-white/95 px-3 backdrop-blur">
          <Link href="/explorer" aria-label="Retour à Explorer" className="-ml-1 flex size-11 items-center justify-center rounded-full hover:bg-gris-100">
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <h1 className="flex-1 truncate text-[17px] font-semibold">{nomsSecteurs[secteur]}</h1>
          <span className="pr-2 text-[13px] text-gris-500">
            {posts.length} projet{posts.length > 1 ? "s" : ""}
          </span>
        </header>
        <div className="p-3 md:px-0">
          {posts.length ? (
            <GrilleExplorer posts={posts} nomsSecteurs={nomsSecteurs} secteur={secteur} />
          ) : (
            <Vide titre="Pas encore de projet dans ce secteur" texte="Sois le premier ou la première à publier !" lien="/creer" action="Publier un projet" />
          )}
        </div>
      </>
    );
  }

  // ---------------------------------------------------------------------------
  // Contenu selon la recherche et l'onglet
  // ---------------------------------------------------------------------------
  const mots = motsRecherche(q);
  let contenu: React.ReactNode = null;

  if (onglet === "talents") {
    let requete = supabase.from("profils").select(COLONNES_AUTEUR).eq("type", "membre").neq("id", moi.id);
    for (const m of mots) requete = requete.or(`prenom.ilike.%${m}%,nom.ilike.%${m}%,pseudo.ilike.%${m}%,titre.ilike.%${m}%`);
    const { data } = await requete.order("nb_recos", { ascending: false }).limit(30);
    const talents = (data as unknown as Auteur[] | null) ?? [];
    contenu = talents.length ? (
      <Bloc titre={q ? `${talents.length} talent${talents.length > 1 ? "s" : ""}` : "Les plus recommandés"}>
        <ul className="divide-y divide-border">{talents.map((t) => <LigneTalent key={t.id} talent={t} />)}</ul>
      </Bloc>
    ) : (
      <Vide titre="Aucun talent trouvé" texte="Essaie un prénom, un nom ou une compétence." />
    );
  } else if (onglet === "projets") {
    let requete = supabase.rpc("posts_filtres", { p_avec_media: true });
    for (const m of mots) requete = requete.ilike("texte", `%${m}%`);
    const [{ data }, nbParSecteur] = await Promise.all([requete.order("created_at", { ascending: false }).limit(30), q ? Promise.resolve({}) : compterParSecteur(supabase)]);
    const posts = (data as PostDetail[] | null) ?? [];
    contenu = (
      <>
        {!q && (
          <Bloc titre="Secteurs">
            <div className="p-3 pt-0">
              <TuilesSecteurs secteurs={secteurs} nbParSecteur={nbParSecteur} />
            </div>
          </Bloc>
        )}
        {posts.length ? (
          <Bloc titre={q ? `${posts.length} projet${posts.length > 1 ? "s" : ""}` : "Projets récents"}>
            <div className="p-3 pt-0">
              <GrilleExplorer posts={posts} nomsSecteurs={nomsSecteurs} secteur={null} />
            </div>
          </Bloc>
        ) : (
          <Vide titre="Aucun projet trouvé" texte="Essaie un autre mot-clé : une techno, un langage, un sujet." />
        )}
      </>
    );
  } else if (onglet === "entreprises") {
    let requete = supabase.from("entreprises").select("id, slug, nom, logo_url, villes, secteurs");
    for (const m of mots) requete = requete.ilike("nom", `%${m}%`);
    const [{ data }, recrutent] = await Promise.all([requete.order("nom").limit(40), supabase.rpc("entreprises_qui_recrutent", { limite: 30 })]);
    const nbOffres = new Map(((recrutent.data as EntrepriseRecrute[] | null) ?? []).map((e) => [e.id, e.nb_offres]));
    const entreprises = (data as { id: string; slug: string; nom: string; logo_url: string | null; villes: string[]; secteurs: string[] }[] | null) ?? [];
    contenu = entreprises.length ? (
      <Bloc titre={q ? `${entreprises.length} entreprise${entreprises.length > 1 ? "s" : ""}` : "Entreprises"}>
        <ul className="divide-y divide-border">
          {entreprises.map((e) => {
            const n = nbOffres.get(e.id) ?? 0;
            return (
              <LigneOrganisation
                key={e.id}
                href={`/e/${e.slug}`}
                id={e.id}
                nom={e.nom}
                logo={e.logo_url}
                detail={[n ? `${n} offre${n > 1 ? "s" : ""}` : "Aucune offre en ce moment", e.villes.join(", ")].filter(Boolean).join(" · ")}
              />
            );
          })}
        </ul>
      </Bloc>
    ) : (
      <Vide titre="Aucune entreprise trouvée" texte="Vérifie l'orthographe du nom." />
    );
  } else if (onglet === "ecoles") {
    let requete = supabase.from("ecoles").select("id, slug, nom, ville, logo_url, formations");
    for (const m of mots) requete = requete.ilike("nom", `%${m}%`);
    const { data } = await requete.order("nom").limit(40);
    const ecoles = (data as Pick<Ecole, "id" | "slug" | "nom" | "ville" | "logo_url" | "formations">[] | null) ?? [];
    contenu = ecoles.length ? (
      <Bloc titre={q ? `${ecoles.length} école${ecoles.length > 1 ? "s" : ""}` : "Écoles"}>
        <ul className="divide-y divide-border">
          {ecoles.map((e) => (
            <LigneOrganisation
              key={e.id}
              href={`/ecoles/${e.slug}`}
              id={e.id}
              nom={e.nom}
              logo={e.logo_url}
              detail={[e.ville, e.formations.length ? `${e.formations.length} formation${e.formations.length > 1 ? "s" : ""}` : null].filter(Boolean).join(" · ")}
            />
          ))}
        </ul>
      </Bloc>
    ) : (
      <Vide titre="Aucune école trouvée" texte="Vérifie l'orthographe du nom." />
    );
  } else {
    // Accueil d'Explorer : secteurs, talents près de toi, entreprises qui recrutent.
    const lat = texte("lat") ? Number(texte("lat")) : moi.lat;
    const lng = texte("lng") ? Number(texte("lng")) : moi.lng;
    const rayon = Number(texte("rayon")) || Math.max(moi.mobilite_km || 0, 50);
    const ville = texte("ville") || moi.commune_nom;
    const avecLieu = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

    const [nbParSecteur, proches, recrutent] = await Promise.all([
      compterParSecteur(supabase),
      avecLieu ? supabase.rpc("talents_proches", { p_lat: lat, p_lng: lng, p_rayon: rayon, limite: 12 }) : Promise.resolve({ data: [] }),
      supabase.rpc("entreprises_qui_recrutent", { limite: 6 }),
    ]);
    const distances = new Map(((proches.data as { id: string; distance_km: number }[] | null) ?? []).map((t) => [t.id, t.distance_km]));
    let talents: Auteur[] = [];
    if (distances.size) {
      const { data } = await supabase.from("profils").select(COLONNES_AUTEUR).in("id", [...distances.keys()]);
      talents = ((data as unknown as Auteur[] | null) ?? []).sort((a, b) => (distances.get(a.id) ?? 0) - (distances.get(b.id) ?? 0));
    }
    const entreprises = (recrutent.data as EntrepriseRecrute[] | null) ?? [];

    contenu = (
      <>
        <Bloc titre="Secteurs">
          <div className="p-3 pt-0">
            <TuilesSecteurs secteurs={secteurs} nbParSecteur={nbParSecteur} />
          </div>
        </Bloc>

        <Bloc titre="Talents près de toi" action={<RegleLieu libelle={avecLieu && ville ? `${ville} · ${rayon} km` : "Choisir une ville"} />}>
          {talents.length ? (
            <ul className="flex snap-x gap-2.5 overflow-x-auto px-4 pb-4 sans-barre" aria-label="Talents près de toi">
              {talents.map((t) => (
                <li key={t.id}>
                  <CarteTalent talent={t} distance={distances.get(t.id) ?? null} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 pb-4 text-[14px] text-gris-500">
              {avecLieu ? "Aucun talent dans ce rayon : essaie un rayon plus grand." : "Choisis une ville pour voir les talents autour."}
            </p>
          )}
        </Bloc>

        <Bloc titre="Entreprises qui recrutent en ce moment" action={<Link href="/opportunites?onglet=toutes" className="text-[13px] font-medium underline underline-offset-4">Toutes les offres</Link>}>
          {entreprises.length ? (
            <ul className="divide-y divide-border">
              {entreprises.map((e) => (
                <LigneOrganisation
                  key={e.id}
                  href={`/e/${e.slug}`}
                  id={e.id}
                  nom={e.nom}
                  logo={e.logo_url}
                  detail={`${e.nb_offres} offre${e.nb_offres > 1 ? "s" : ""} · ${e.villes.join(", ")}`}
                />
              ))}
            </ul>
          ) : (
            <p className="px-4 pb-4 text-[14px] text-gris-500">Aucune offre ouverte pour le moment.</p>
          )}
        </Bloc>
      </>
    );
  }

  return (
    <>
      <div className="bg-white px-4 pb-3 pt-4 md:mb-3 md:rounded-xl md:border md:border-border lg:mt-0">
        <h1 className="text-[22px] font-semibold tracking-tight">Explorer</h1>
        <form action="/explorer" role="search" className="relative mt-3">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gris-400" aria-hidden />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Une personne, un projet, une entreprise"
            aria-label="Rechercher une personne, un projet, une entreprise"
            className="h-12 w-full rounded-full border border-input bg-gris-50 pl-12 pr-4 text-[15px] outline-none focus:border-noir focus:bg-white"
          />
          {onglet && <input type="hidden" name="onglet" value={onglet} />}
        </form>
        <OngletsCapsule className="mt-3" onglets={ONGLETS.map((o) => ({ href: lienOnglet(o.valeur), libelle: o.libelle, actif: onglet === o.valeur }))} />
        {(q || onglet) && (
          <p className="mt-2 text-center">
            <Link href="/explorer" className="text-[13px] font-medium text-gris-600 underline underline-offset-4 hover:text-noir">
              Revenir à l&apos;accueil d&apos;Explorer
            </Link>
          </p>
        )}
      </div>
      <div className="mt-2 space-y-2 md:mt-0 md:space-y-3">{contenu}</div>
    </>
  );
}

function Bloc({ titre, action, children }: { titre: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-white md:rounded-xl md:border md:border-border">
      <div className="flex min-h-12 items-center justify-between gap-2 px-4 pt-2">
        <h2 className="text-[16px] font-semibold">{titre}</h2>
        {action}
      </div>
      <div className="pt-1">{children}</div>
    </section>
  );
}

function Vide({ titre, texte, lien, action }: { titre: string; texte: string; lien?: string; action?: string }) {
  return (
    <div className="bg-white px-6 py-14 text-center md:rounded-xl md:border md:border-border">
      <p className="text-[16px] font-semibold">{titre}</p>
      <p className="mt-1 text-[14px] text-gris-500">{texte}</p>
      {lien && action && (
        <Link href={lien} className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
          {action}
        </Link>
      )}
    </div>
  );
}
