import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Plus } from "lucide-react";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs, getSecteurs, lireFiltresFil } from "@/lib/donnees";
import { NomSezam } from "@/components/marque";
import { OngletsCapsule } from "@/components/onglets-capsule";
import { FiltresLieuSecteur } from "@/components/filtres/filtres-lieu-secteur";
import { FilInfini } from "@/components/fil/fil-infini";
import { PointNouveau } from "@/components/temps-reel/compteurs";
import type { PostDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Accueil" };

/** Accueil : le fil (section 5.2). Découvrir = posts récents filtrés ; Abonnements = comptes suivis. */
export default async function PageAccueil({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const f = lireFiltresFil(params);
  const supabase = await creerClientServeur();
  // Le fil n'attend pas le profil : tout part en même temps (seul le compteur a besoin de mon id).
  const moiPromesse = exigerMoi();
  const [moi, { data }, secteurs, nomsSecteurs, notifs] = await Promise.all([
    moiPromesse,
    supabase.rpc("fil", { onglet: f.onglet, secteurs: f.secteurs, lat: f.lat, lng: f.lng, rayon_km: f.rayon, limite: 10, curseur: null }),
    getSecteurs(),
    getNomsSecteurs(),
    moiPromesse.then((m) => supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", m.id).eq("lu", false)),
  ]);

  // Paramètres conservés dans l'adresse des onglets et de la vue plein écran.
  const garder = new URLSearchParams();
  if (f.secteurs.length) garder.set("secteurs", f.secteurs.join(","));
  if (f.lat !== null) {
    garder.set("ville", f.ville ?? "");
    garder.set("lat", String(f.lat));
    garder.set("lng", String(f.lng));
    garder.set("rayon", String(f.rayon));
  }
  const avec = (onglet: string) => {
    const p = new URLSearchParams(garder);
    if (onglet === "abonnements") p.set("onglet", "abonnements");
    const s = p.toString();
    return `/accueil${s ? `?${s}` : ""}`;
  };
  const contexte = new URLSearchParams(garder);
  contexte.set("depuis", "fil");
  contexte.set("onglet", f.onglet);

  return (
    <>
      {/* En-tête téléphone : le nom, la cloche et « Créer » */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur lg:hidden">
        <NomSezam />
        <div className="flex items-center gap-1">
          <Link href="/notifications" aria-label="Notifications" className="relative flex size-11 items-center justify-center rounded-full hover:bg-gris-100">
            <Bell className="size-[22px]" aria-hidden />
            <PointNouveau cle="notifications" initial={notifs.count ?? 0} />
          </Link>
          <Link href="/creer" className="flex h-9 items-center gap-1 rounded-full bg-noir px-4 text-[13.5px] font-semibold text-white">
            <Plus className="size-4" aria-hidden /> Créer
          </Link>
        </div>
      </header>

      <div className="space-y-3 bg-white px-4 pb-3 pt-3 md:rounded-xl md:border md:border-border lg:mb-3">
        <OngletsCapsule
          onglets={[
            { href: avec("decouvrir"), libelle: "Découvrir", actif: f.onglet === "decouvrir" },
            { href: avec("abonnements"), libelle: "Abonnements", actif: f.onglet === "abonnements" },
          ]}
        />
        <FiltresLieuSecteur secteurs={secteurs} />
      </div>

      <FilInfini
        initiaux={(data as PostDetail[]) ?? []}
        filtres={{ onglet: f.onglet, secteurs: f.secteurs, lat: f.lat, lng: f.lng, rayon: f.rayon }}
        moiId={moi.id}
        nomsSecteurs={nomsSecteurs}
        contexte={contexte.toString()}
        lectureAuto={moi.lecture_auto}
        vide={
          <div className="bg-white px-6 py-16 text-center md:rounded-xl md:border md:border-border">
            <p className="text-[16px] font-semibold">
              {f.onglet === "abonnements" ? "Aucun post de tes abonnements" : "Aucun post avec ces filtres"}
            </p>
            <p className="mt-1 text-[14px] text-gris-500">
              {f.onglet === "abonnements" ? "Abonne-toi à des profils depuis Explorer." : "Élargis le rayon ou choisis d'autres secteurs."}
            </p>
            <Link href={f.onglet === "abonnements" ? "/explorer" : "/accueil"} className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
              {f.onglet === "abonnements" ? "Explorer" : "Tout afficher"}
            </Link>
          </div>
        }
      />
    </>
  );
}
