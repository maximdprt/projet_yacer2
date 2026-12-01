import Link from "next/link";
import { Briefcase, FolderGit2, MapPin } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { NomAvecBadges } from "@/components/badges";
import { LIBELLE_CONTRAT, LIBELLE_MODE, depotGithub, urlMedia } from "@/lib/format";
import type { Contrat, ModeTravail } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Carte } from "@/components/messagerie/donnees";

/** Carte partagée dans une conversation : une offre, un projet ou un profil. */
export function CartePartagee({ carte, deMoi }: { carte: Carte | undefined; deMoi: boolean }) {
  const cadre = cn("block w-[260px] max-w-full overflow-hidden rounded-[14px] border bg-white text-noir transition-colors hover:border-noir", deMoi ? "border-noir/20" : "border-border");

  if (!carte) {
    return <p className="rounded-[14px] border border-dashed border-border px-3 py-2 text-[13px] text-gris-500">Contenu indisponible</p>;
  }

  if (carte.type === "offre") {
    return (
      <Link href={`/opportunites?onglet=toutes&offre=${carte.id}`} className={cadre}>
        <div className="flex items-center gap-2 border-b border-border bg-gris-50 px-3 py-2 text-[11.5px] font-medium uppercase tracking-wide text-gris-500">
          <Briefcase className="size-3.5" aria-hidden /> Offre partagée
        </div>
        <div className="flex gap-3 p-3">
          {carte.entreprise && <Avatar profil={{ id: carte.id, nom: carte.entreprise.nom, logo_url: carte.entreprise.logo_url }} taille={40} carre />}
          <div className="min-w-0">
            <p className="line-clamp-2 text-[14px] font-semibold leading-snug">{carte.titre}</p>
            <p className="mt-0.5 truncate text-[12.5px] text-gris-500">
              {carte.entreprise?.nom} · {LIBELLE_CONTRAT[carte.contrat as Contrat] ?? carte.contrat}
            </p>
            {carte.commune_nom && (
              <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-gris-500">
                <MapPin className="size-3" aria-hidden /> {carte.commune_nom} · {LIBELLE_MODE[carte.mode as ModeTravail] ?? carte.mode}
              </p>
            )}
          </div>
        </div>
      </Link>
    );
  }

  if (carte.type === "post") {
    const image = urlMedia(carte.couverture);
    const depot = depotGithub(carte.github_url);
    return (
      <Link href={`/regarder/${carte.id}`} className={cadre}>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-32 w-full object-cover" />
        )}
        <div className="p-3">
          <p className="text-[11.5px] font-medium uppercase tracking-wide text-gris-500">
            Projet de {carte.auteur.prenom} {carte.auteur.nom}
          </p>
          <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[13.5px] leading-snug">{carte.texte}</p>
          {depot && (
            <span className="mt-2 inline-flex h-6 max-w-full items-center gap-1.5 rounded-full bg-noir px-2 font-mono text-[11.5px] text-white">
              <FolderGit2 className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{depot}</span>
            </span>
          )}
        </div>
      </Link>
    );
  }

  const p = carte.profil;
  return (
    <Link href={`/in/${p.pseudo}`} className={cn(cadre, "flex items-center gap-3 p-3")}>
      <Avatar profil={p} taille={44} />
      <span className="min-w-0">
        <NomAvecBadges prenom={p.prenom} nom={p.nom} verifie={p.eleve_verifie} etoile={p.etoile} className="text-[14px] font-semibold" />
        <span className="block truncate text-[12.5px] text-gris-500">{p.titre}</span>
        <span className="block truncate font-mono text-[11.5px] text-gris-500">@{p.pseudo}</span>
      </span>
    </Link>
  );
}
