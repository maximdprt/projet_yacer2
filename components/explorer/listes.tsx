import Link from "next/link";
import { Images, Play } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CleReco, NomAvecBadges } from "@/components/badges";
import { urlMedia } from "@/lib/format";
import type { Auteur, PostDetail } from "@/lib/types";
import { texteDistance } from "@/components/opportunites/types";

/** Carte d'un talent dans le carrousel « Talents près de toi ». */
export function CarteTalent({ talent, distance }: { talent: Auteur; distance: number | null }) {
  return (
    <Link
      href={`/in/${talent.pseudo}`}
      className="flex w-[150px] shrink-0 snap-start flex-col items-center rounded-[14px] border border-border bg-white p-3 text-center transition-colors hover:border-noir"
    >
      <Avatar profil={talent} taille={64} />
      <NomAvecBadges prenom={talent.prenom} nom={talent.nom} verifie={talent.eleve_verifie} etoile={talent.etoile} className="mt-2 max-w-full justify-center text-[13.5px] font-semibold" />
      <span className="mt-0.5 line-clamp-2 min-h-[32px] text-[12px] leading-4 text-gris-500">{talent.titre}</span>
      <span className="mt-2 flex items-center gap-1 text-[12px] font-medium text-noir">
        <CleReco className="size-3.5" /> {talent.nb_recos.toLocaleString("fr-FR")}
        {distance !== null && <span className="font-normal text-gris-500"> · {texteDistance(distance)}</span>}
      </span>
    </Link>
  );
}

/** Ligne d'un talent (résultats de recherche, onglet Talents). */
export function LigneTalent({ talent }: { talent: Auteur }) {
  return (
    <li>
      <Link href={`/in/${talent.pseudo}`} className="flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-gris-50">
        <Avatar profil={talent} taille={44} />
        <span className="min-w-0 flex-1">
          <NomAvecBadges prenom={talent.prenom} nom={talent.nom} verifie={talent.eleve_verifie} etoile={talent.etoile} className="text-[14.5px] font-semibold" />
          <span className="block truncate text-[12.5px] text-gris-500">{[talent.titre, talent.commune_nom].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="flex items-center gap-1 text-[13px] font-medium">
          <CleReco className="size-3.5" /> {talent.nb_recos.toLocaleString("fr-FR")}
        </span>
      </Link>
    </li>
  );
}

/** Ligne d'une entreprise ou d'une école (logo carré). */
export function LigneOrganisation({ href, id, nom, logo, detail }: { href: string; id: string; nom: string; logo: string | null; detail: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-gris-50">
        <Avatar profil={{ id, nom, logo_url: logo }} taille={44} carre />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-semibold">{nom}</span>
          <span className="block truncate text-[12.5px] text-gris-500">{detail}</span>
        </span>
      </Link>
    </li>
  );
}

/**
 * Grille de projets d'Explorer : toucher un projet ouvre la vue plein écran
 * dans le contexte Explorer (même secteur, ou tous les secteurs).
 */
export function GrilleExplorer({ posts, nomsSecteurs, secteur }: { posts: PostDetail[]; nomsSecteurs: Record<string, string>; secteur: string | null }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {posts.map((p) => {
        const m = p.medias[0];
        const image = m ? (m.type === "video" ? urlMedia(m.couverture) : urlMedia(m.chemin)) : null;
        const titre = p.texte.split(/[.!?\n]/)[0].slice(0, 70);
        const contexte = new URLSearchParams({ depuis: "explorer" });
        if (secteur) contexte.set("secteur", secteur);
        return (
          <li key={p.id}>
            <Link href={`/regarder/${p.id}?${contexte}`} scroll={false} className="group block" aria-label={`Ouvrir le projet de ${p.auteur.prenom} : ${titre}`}>
              <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-noir">
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-[1.03]" />
                )}
                {m?.type === "video" && <Play className="absolute right-2 top-2 size-5 fill-white text-white drop-shadow" aria-hidden />}
                {p.medias.length > 1 && <Images className="absolute right-2 top-2 size-5 text-white drop-shadow" aria-hidden />}
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
                  <Avatar profil={p.auteur} taille={22} />
                  <span className="truncate text-[12px] font-medium text-white">
                    {p.auteur.prenom} {p.auteur.nom}
                  </span>
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-[13.5px] font-medium leading-snug">{titre}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-gris-500">
                {p.secteur && (
                  <>
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden /> {nomsSecteurs[p.secteur]} ·
                  </>
                )}
                <CleReco className="size-3" /> {p.nb_recos}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
