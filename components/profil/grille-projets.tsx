import Link from "next/link";
import { Images, Play } from "lucide-react";
import { CleReco } from "@/components/badges";
import { urlMedia } from "@/lib/format";
import type { PostDetail } from "@/lib/types";

/**
 * Onglet Projets : grille de 2 colonnes (média, titre, secteur, recommandations).
 * Toucher un projet ouvre la vue plein écran avec les projets du même profil.
 */
export function GrilleProjets({ posts, nomsSecteurs, auteurId, estMoi }: { posts: PostDetail[]; nomsSecteurs: Record<string, string>; auteurId: string; estMoi: boolean }) {
  const projets = posts.filter((p) => p.medias.length > 0);
  if (projets.length === 0) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="text-[15px] font-semibold">Aucun projet publié</p>
        {estMoi && (
          <Link href="/creer" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
            Publier mon premier projet
          </Link>
        )}
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 p-3">
      {projets.map((p) => {
        const m = p.medias[0];
        const image = m.type === "video" ? urlMedia(m.couverture) : urlMedia(m.chemin);
        const titre = p.texte.split(/[.!?\n]/)[0].slice(0, 70);
        return (
          <li key={p.id}>
            <Link href={`/regarder/${p.id}?depuis=profil&auteur=${auteurId}`} scroll={false} className="group block" aria-label={`Ouvrir le projet : ${titre}`}>
              <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-noir">
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-[1.03]" />
                )}
                {m.type === "video" && <Play className="absolute right-2 top-2 size-5 fill-white text-white drop-shadow" aria-hidden />}
                {p.medias.length > 1 && <Images className="absolute right-2 top-2 size-5 text-white drop-shadow" aria-hidden />}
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
