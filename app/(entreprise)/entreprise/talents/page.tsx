import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Scale } from "lucide-react";
import { getEspaceEntreprise } from "@/lib/entreprise";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getSecteurs } from "@/lib/donnees";
import { phraseRecherche } from "@/lib/format";
import { Avatar } from "@/components/avatar";
import { CleReco, NomAvecBadges } from "@/components/badges";
import { Raisons, TitreEspace } from "@/components/entreprise/pastilles-entreprise";
import { BoutonMessage } from "@/components/entreprise/boutons-entreprise";
import { FiltresTalents } from "@/components/entreprise/filtres-talents";
import type { Contrat } from "@/lib/types";

export const metadata: Metadata = { title: "Chercher des talents" };

type Resultat = { membre_id: string; rang: number; raisons: string[]; distance_km: number | null };
type Talent = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  avatar_url: string | null;
  titre: string | null;
  commune_nom: string | null;
  eleve_verifie: boolean;
  etoile: boolean;
  nb_recos: number;
  recherche_contrats: Contrat[];
  disponibilite: string | null;
  ecoles: { nom: string } | null;
};

/**
 * Chercher des talents (section 7.1) : seuls les membres qui ont accepté d'être visibles des
 * recruteurs apparaissent (filtré en SQL par chercher_talents). Classement par règles publiques.
 */
export default async function PageTalents({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const espace = await getEspaceEntreprise();
  if (!espace) return null;
  const p = await searchParams;
  const t = (cle: string) => (typeof p[cle] === "string" ? (p[cle] as string) : "");
  const nombre = (cle: string) => (t(cle) && !Number.isNaN(Number(t(cle))) ? Number(t(cle)) : null);
  const valeurs = {
    secteur: t("secteur"),
    type: ["alternance", "stage", "cdi"].includes(t("type")) ? t("type") : "",
    disponibilite: /^\d{4}-\d{2}-\d{2}$/.test(t("dispo")) ? t("dispo") : "",
    ville: t("ville") || null,
    lat: nombre("lat"),
    lng: nombre("lng"),
    rayon: [10, 30, 50, 100].includes(nombre("rayon") ?? 0) ? (nombre("rayon") as number) : 30,
  };
  const avecLieu = valeurs.lat !== null && valeurs.lng !== null;

  const supabase = await creerClientServeur();
  const [secteurs, { data }] = await Promise.all([
    getSecteurs(),
    supabase.rpc("chercher_talents", {
      filtres: {
        secteur: valeurs.secteur,
        type: valeurs.type,
        disponibilite: valeurs.disponibilite,
        ...(avecLieu ? { lat: valeurs.lat, lng: valeurs.lng, rayon: valeurs.rayon } : {}),
      },
    }),
  ]);
  const resultats = (data as Resultat[] | null) ?? [];
  const ids = resultats.map((r) => r.membre_id);
  const { data: profilsData } = ids.length
    ? await supabase
        .from("profils")
        .select("id, pseudo, prenom, nom, avatar_url, titre, commune_nom, eleve_verifie, etoile, nb_recos, recherche_contrats, disponibilite, ecoles!profils_ecole_id_fkey(nom)")
        .in("id", ids)
    : { data: [] };
  const profils = new Map(((profilsData as unknown as Talent[]) ?? []).map((x) => [x.id, x]));
  const talents = resultats.map((r) => ({ ...r, profil: profils.get(r.membre_id) })).filter((r): r is typeof r & { profil: Talent } => !!r.profil);

  return (
    <>
      <TitreEspace titre="Chercher des talents" description="Seuls les membres qui ont accepté d'être visibles des recruteurs apparaissent." />
      <FiltresTalents secteurs={secteurs} valeurs={valeurs} />

      <p className="mb-3 mt-5 flex flex-wrap items-center gap-1.5 text-[13px] text-gris-500">
        <strong className="text-noir">{talents.length} talent{talents.length > 1 ? "s" : ""}</strong>
        <span>· classés avec des règles publiques, sans IA.</span>
        <Scale className="size-3.5" aria-hidden />
        <Link href="/comment-ca-marche" className="underline underline-offset-2 hover:text-noir">
          Comment ça marche
        </Link>
      </p>

      {talents.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-14 text-center">
          <p className="text-[16px] font-semibold">Aucun talent avec ces filtres</p>
          <p className="mt-1 text-[14px] text-gris-500">Élargissez le rayon, ou retirez un filtre.</p>
          <Link href="/entreprise/talents" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
            Tout afficher
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {talents.map((r) => (
            <li key={r.membre_id} className="flex flex-col rounded-2xl border border-border bg-white p-4">
              <div className="flex items-start gap-3">
                <Avatar profil={r.profil} taille={48} />
                <div className="min-w-0 flex-1">
                  <NomAvecBadges prenom={r.profil.prenom} nom={r.profil.nom} verifie={r.profil.eleve_verifie} etoile={r.profil.etoile} className="text-[15px] font-semibold" />
                  <p className="truncate text-[13px] text-gris-600">{r.profil.titre}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-gris-500">
                    <MapPin className="size-3" aria-hidden />
                    {[r.profil.commune_nom, r.profil.ecoles?.nom].filter(Boolean).join(" · ") || "Ville non renseignée"}
                    {r.distance_km !== null && ` · ${r.distance_km < 1 ? "< 1" : Math.round(r.distance_km)} km`}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold">
                  <CleReco className="size-3.5" /> {r.profil.nb_recos.toLocaleString("fr-FR")}
                </span>
              </div>
              {phraseRecherche(r.profil.recherche_contrats, r.profil.disponibilite) && (
                <p className="mt-2 text-[13px]">{phraseRecherche(r.profil.recherche_contrats, r.profil.disponibilite)}</p>
              )}
              <Raisons raisons={r.raisons} className="mt-2" />
              <div className="mt-auto flex gap-2 pt-3">
                <Link href={`/in/${r.profil.pseudo}`} className="inline-flex h-9 flex-1 items-center justify-center rounded-full border border-border text-[13px] font-medium hover:border-noir">
                  Profil
                </Link>
                <BoutonMessage membreId={r.membre_id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
