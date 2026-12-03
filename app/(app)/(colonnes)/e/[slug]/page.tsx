import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink, MapPin } from "lucide-react";
import { getMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";
import { distanceKm } from "@/lib/regles/classement";
import { EntetePage } from "@/components/layout/entete-page";
import { Avatar } from "@/components/avatar";
import { CartePost } from "@/components/post/carte-post";
import { CarteOffre } from "@/components/opportunites/carte-offre";
import { etatOffres, infosCandidat } from "@/components/opportunites/donnees";
import { SELECT_OFFRE, type OffreCarte } from "@/components/opportunites/types";
import type { Entreprise, PostDetail } from "@/lib/types";

type Parametres = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametres): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("entreprises").select("nom").eq("slug", slug).maybeSingle();
  return { title: data?.nom ?? "Entreprise" };
}

/** Page publique d'une entreprise (section 7.1) : présentation, offres ouvertes et posts de ses recruteurs. */
export default async function PageEntreprise({ params }: Parametres) {
  const { slug } = await params;
  const supabase = await creerClientServeur();
  const [{ data }, moi] = await Promise.all([
    supabase.from("entreprises").select("id, slug, nom, logo_url, description, site, secteurs, villes, demo").eq("slug", slug).maybeSingle(),
    getMoi(),
  ]);
  if (!data) notFound();
  const e = data as Entreprise;

  const [offres, recruteurs, noms] = await Promise.all([
    supabase.from("offres").select(SELECT_OFFRE).eq("entreprise_id", e.id).eq("statut", "ouverte").order("created_at", { ascending: false }),
    supabase.from("profils").select("id").eq("entreprise_id", e.id),
    getNomsSecteurs(),
  ]);
  const listeOffres = (offres.data as OffreCarte[] | null) ?? [];
  const idsRecruteurs = ((recruteurs.data as { id: string }[] | null) ?? []).map((r) => r.id);
  const [posts, etat, candidat] = await Promise.all([
    idsRecruteurs.length
      ? supabase.from("posts_details").select("*").in("auteur_id", idsRecruteurs).order("created_at", { ascending: false }).limit(10)
      : Promise.resolve({ data: [] }),
    etatOffres(moi?.id ?? null, listeOffres.map((o) => o.id)),
    infosCandidat(moi),
  ]);
  const listePosts = (posts.data as PostDetail[] | null) ?? [];

  return (
    <>
      <EntetePage titre={e.nom} retour="/explorer?onglet=entreprises" />

      <section className="bg-white p-4 md:mt-3 md:rounded-xl md:border md:border-border lg:mt-0">
        <div className="flex items-center gap-4">
          <Avatar profil={{ id: e.id, nom: e.nom, logo_url: e.logo_url }} taille={72} carre />
          <div className="min-w-0">
            <h2 className="text-[22px] font-semibold leading-tight tracking-tight">{e.nom}</h2>
            {e.secteurs.length > 0 && <p className="mt-1 text-[13.5px] text-gris-600">{e.secteurs.map((s) => noms[s] ?? s).join(" · ")}</p>}
            {e.villes.length > 0 && (
              <p className="mt-0.5 flex items-center gap-1 text-[13px] text-gris-500">
                <MapPin className="size-3.5" aria-hidden /> {e.villes.join(", ")}
              </p>
            )}
          </div>
        </div>
        {e.description && <p className="mt-4 whitespace-pre-wrap text-[14.5px] leading-relaxed">{e.description}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {e.site && (
            <a
              href={e.site}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-[13.5px] font-semibold hover:border-noir"
            >
              Site web <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
          <span className="text-[13px] text-gris-500">
            {listeOffres.length} offre{listeOffres.length > 1 ? "s" : ""} ouverte{listeOffres.length > 1 ? "s" : ""}
          </span>
        </div>
      </section>

      <h2 className="px-4 pb-2 pt-5 text-[16px] font-semibold md:px-1">Offres</h2>
      <div className="space-y-3">
        {listeOffres.length ? (
          listeOffres.map((o) => (
            <CarteOffre
              key={o.id}
              offre={o}
              distance={distanceKm(moi?.lat ?? null, moi?.lng ?? null, o.lat, o.lng)}
              nbCandidatures={etat.nombres ? (etat.nombres.get(o.id) ?? 0) : null}
              dejaPostule={etat.postulees.has(o.id)}
              enregistree={etat.enregistrees.has(o.id)}
              candidat={candidat}
              nomsSecteurs={noms}
            />
          ))
        ) : (
          <p className="bg-white px-4 py-8 text-center text-[14px] text-gris-500 md:rounded-xl md:border md:border-border">Aucune offre ouverte en ce moment.</p>
        )}
      </div>

      {listePosts.length > 0 && (
        <>
          <h2 className="px-4 pb-2 pt-5 text-[16px] font-semibold md:px-1">Posts de l&apos;équipe</h2>
          <div className="space-y-3 pb-6">
            {listePosts.map((post) => (
              <CartePost key={post.id} post={post} moiId={moi?.id ?? null} nomsSecteurs={noms} contexte="depuis=fil" lectureAuto={moi?.lecture_auto ?? true} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
