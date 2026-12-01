import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs, getSecteurs } from "@/lib/donnees";
import { distanceKm } from "@/lib/regles/classement";
import { EntetePage } from "@/components/layout/entete-page";
import { OngletsCapsule } from "@/components/onglets-capsule";
import { FiltresLieuSecteur } from "@/components/filtres/filtres-lieu-secteur";
import { FiltreType } from "@/components/opportunites/filtre-type";
import { CarteOffre } from "@/components/opportunites/carte-offre";
import { ListeCandidatures } from "@/components/opportunites/liste-candidatures";
import { etatOffres, infosCandidat } from "@/components/opportunites/donnees";
import { SELECT_OFFRE, type MaCandidature, type OffreCarte } from "@/components/opportunites/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Opportunités" };

type Onglet = "pour-moi" | "toutes" | "candidatures" | "enregistrees";
type Recherche = Record<string, string | string[] | undefined>;

/**
 * Opportunités (section 5.6) : « Faites pour moi » (classement à règles fixes de la section 6,
 * jamais de score affiché), « Toutes », « Candidatures » (statuts en temps réel) et les offres enregistrées.
 */
export default async function PageOpportunites({ searchParams }: { searchParams: Promise<Recherche> }) {
  const moi = await exigerMoi();
  const p = await searchParams;
  const texte = (cle: string) => (typeof p[cle] === "string" ? (p[cle] as string) : "");
  const onglet: Onglet = (["toutes", "candidatures", "enregistrees"] as const).find((o) => o === texte("onglet")) ?? "pour-moi";
  const type = ["alternance", "stage", "cdi"].includes(texte("type")) ? texte("type") : "";
  const secteur = texte("secteurs").split(",").filter(Boolean)[0] ?? "";
  const lat = texte("lat") ? Number(texte("lat")) : null;
  const lng = texte("lng") ? Number(texte("lng")) : null;
  const rayon = texte("rayon") ? Number(texte("rayon")) : null;
  const avecLieu = lat !== null && lng !== null && rayon !== null && [lat, lng, rayon].every((n) => !Number.isNaN(n));

  const supabase = await creerClientServeur();
  const [secteurs, nomsSecteurs] = await Promise.all([getSecteurs(), getNomsSecteurs()]);

  // Adresse d'un onglet en gardant les filtres.
  const lien = (o: Onglet) => {
    const q = new URLSearchParams();
    for (const cle of ["type", "secteurs", "ville", "lat", "lng", "rayon", "cp"]) if (texte(cle)) q.set(cle, texte(cle));
    if (o !== "pour-moi") q.set("onglet", o);
    const s = q.toString();
    return `/opportunites${s ? `?${s}` : ""}`;
  };

  // --- Les offres affichées selon l'onglet ---------------------------------
  let offres: { offre: OffreCarte; raisons: string[]; distance: number | null }[] = [];
  let candidatures: MaCandidature[] = [];

  if (onglet === "pour-moi") {
    const filtres: Record<string, string | number> = {};
    if (type) filtres.type = type;
    if (secteur) filtres.secteur = secteur;
    if (avecLieu) Object.assign(filtres, { lat: lat!, lng: lng!, rayon: rayon! });
    const { data: classees } = await supabase.rpc("classer_offres", { filtres });
    const rangs = (classees as { offre_id: string; rang: number; raisons: string[]; distance_km: number | null }[] | null) ?? [];
    if (rangs.length) {
      const { data } = await supabase.from("offres").select(SELECT_OFFRE).in("id", rangs.map((r) => r.offre_id));
      const parId = new Map(((data as OffreCarte[] | null) ?? []).map((o) => [o.id, o]));
      offres = rangs
        .filter((r) => parId.has(r.offre_id))
        .map((r) => ({ offre: parId.get(r.offre_id)!, raisons: r.raisons ?? [], distance: r.distance_km }));
    }
  } else if (onglet === "toutes") {
    let requete = supabase.from("offres").select(SELECT_OFFRE).eq("statut", "ouverte").order("created_at", { ascending: false }).limit(100);
    if (type) requete = requete.eq("type", type);
    if (secteur) requete = requete.eq("secteur", secteur);
    const { data } = await requete;
    offres = ((data as OffreCarte[] | null) ?? [])
      // Ville et rayon : les offres en télétravail restent visibles partout.
      .filter((o) => !avecLieu || o.mode === "teletravail" || ((distanceKm(lat, lng, o.lat, o.lng) ?? Infinity) <= rayon!))
      .map((o) => ({ offre: o, raisons: [], distance: distanceKm(moi.lat, moi.lng, o.lat, o.lng) }));
  } else if (onglet === "enregistrees") {
    const { data } = await supabase
      .from("offres_enregistrees")
      .select(`created_at, offre:offres(${SELECT_OFFRE})`)
      .eq("membre_id", moi.id)
      .order("created_at", { ascending: false });
    offres = ((data as unknown as { offre: OffreCarte | null }[] | null) ?? [])
      .filter((l) => l.offre) // une offre clôturée n'est plus visible
      .map((l) => ({ offre: l.offre!, raisons: [], distance: distanceKm(moi.lat, moi.lng, l.offre!.lat, l.offre!.lng) }));
  } else {
    const { data } = await supabase
      .from("candidatures")
      .select("id, statut, created_at, maj_at, message, offre:offres(id, titre, type, commune_nom, mode, entreprise:entreprises(slug, nom, logo_url))")
      .eq("membre_id", moi.id)
      .order("created_at", { ascending: false });
    candidatures = (data as unknown as MaCandidature[] | null) ?? [];
  }

  const [etat, candidat] = await Promise.all([
    etatOffres(moi.id, offres.map((o) => o.offre.id)),
    onglet === "candidatures" ? Promise.resolve(null) : infosCandidat(moi),
  ]);

  return (
    <>
      <EntetePage
        titre={onglet === "enregistrees" ? "Offres enregistrées" : "Opportunités"}
        retour={onglet === "enregistrees" ? "/opportunites" : undefined}
        actions={
          <Link
            href={lien("enregistrees")}
            aria-label="Offres enregistrées"
            aria-current={onglet === "enregistrees" ? "page" : undefined}
            className="flex size-11 items-center justify-center rounded-full hover:bg-gris-100"
          >
            <Bookmark className={cn("size-[21px]", onglet === "enregistrees" && "fill-noir")} aria-hidden />
          </Link>
        }
      />

      <div className="space-y-3 bg-white px-4 pb-3 pt-3 md:mt-3 md:rounded-xl md:border md:border-border lg:mt-0">
        <OngletsCapsule
          onglets={[
            { href: lien("pour-moi"), libelle: "Faites pour moi", actif: onglet === "pour-moi" },
            { href: lien("toutes"), libelle: "Toutes", actif: onglet === "toutes" },
            { href: lien("candidatures"), libelle: "Candidatures", actif: onglet === "candidatures" },
          ]}
        />
        {(onglet === "pour-moi" || onglet === "toutes") && (
          <>
            <FiltresLieuSecteur secteurs={secteurs} multiple={false} enfants={<FiltreType />} />
            {onglet === "pour-moi" && (
              <p className="text-center text-[13px] leading-relaxed text-gris-500">
                Classées selon ton secteur, ta ville, le type de contrat et ta disponibilité.{" "}
                <Link href="/comment-ca-marche" className="font-medium italic text-noir underline underline-offset-4">
                  Comment ça marche
                </Link>
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-2 space-y-3 md:mt-3">
        {onglet === "candidatures" ? (
          <ListeCandidatures moiId={moi.id} initiales={candidatures} />
        ) : offres.length === 0 ? (
          <EtatVide onglet={onglet} filtre={!!(type || secteur || avecLieu)} lienToutes={lien("toutes")} />
        ) : (
          offres.map(({ offre, raisons, distance }) => (
            <CarteOffre
              key={offre.id}
              offre={offre}
              raisons={raisons}
              distance={distance}
              nbCandidatures={etat.nombres ? (etat.nombres.get(offre.id) ?? 0) : null}
              dejaPostule={etat.postulees.has(offre.id)}
              enregistree={etat.enregistrees.has(offre.id)}
              candidat={candidat}
              nomsSecteurs={nomsSecteurs}
            />
          ))
        )}
      </div>
    </>
  );
}

function EtatVide({ onglet, filtre, lienToutes }: { onglet: Onglet; filtre: boolean; lienToutes: string }) {
  const textes: Record<Exclude<Onglet, "candidatures">, [string, string]> = {
    "pour-moi": [
      "Aucune offre faite pour toi avec ces critères",
      filtre ? "Élargis les filtres, ou regarde toutes les offres." : "Complète ton profil (secteurs, ville, mobilité, contrat recherché) pour des offres plus justes.",
    ],
    toutes: ["Aucune offre avec ces filtres", "Essaie un autre secteur ou un rayon plus grand."],
    enregistrees: ["Aucune offre enregistrée", "Touche le marque-page d'une offre pour la retrouver ici."],
  };
  const [titre, sousTitre] = textes[onglet as Exclude<Onglet, "candidatures">];
  return (
    <div className="bg-white px-6 py-14 text-center md:rounded-xl md:border md:border-border">
      <p className="text-[16px] font-semibold">{titre}</p>
      <p className="mt-1 text-[14px] text-gris-500">{sousTitre}</p>
      <div className="mt-4 flex justify-center gap-2">
        {onglet === "pour-moi" && !filtre && (
          <Link href="/profil/modifier" className="inline-flex h-10 items-center rounded-full border border-border px-5 text-[14px] font-semibold">
            Modifier mon profil
          </Link>
        )}
        {onglet !== "toutes" && (
          <Link href={lienToutes} className="inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
            Toutes les offres
          </Link>
        )}
      </div>
    </div>
  );
}
