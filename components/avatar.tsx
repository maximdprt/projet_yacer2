import { avatarGithub, cn, initiales } from "@/lib/utils";
import type { Statut } from "@/lib/types";

const tailles = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-12 w-12 text-sm",
  conv: "h-14 w-14 text-base", // 56 px : liste des conversations
  lg: "h-24 w-24 text-2xl",
  xl: "h-36 w-36 text-4xl",
};

// Anneau de couleur selon le statut, comme les anneaux de stories :
// violet = en recherche, vert d'eau = en alternance, ambre = pro.
const anneaux: Record<Statut, string> = {
  en_recherche: "ring-violet",
  en_alternance: "ring-vert",
  en_poste: "ring-ambre",
};

/**
 * Avatar rond : celui de GitHub (https://github.com/<pseudo>.png), sinon les initiales.
 * Aucune photo n'est stockée sur la plateforme (données minimales).
 * `statut` ajoute l'anneau de couleur ; `presence` ajoute le point de présence
 * (« en_ligne » = point vert plein, « recent » = anneau vert, actif il y a < 15 min).
 */
export function Avatar({
  prenom,
  nom,
  githubPseudo,
  taille = "md",
  statut,
  presence,
  className,
}: {
  prenom: string;
  nom: string;
  githubPseudo?: string | null;
  taille?: keyof typeof tailles;
  statut?: Statut | null;
  presence?: "en_ligne" | "recent" | null;
  className?: string;
}) {
  const url = avatarGithub(githubPseudo, taille === "xs" || taille === "sm" ? 64 : 200);
  const epaisseur = taille === "xl" || taille === "lg" ? "ring-4" : "ring-2";
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center overflow-hidden rounded-full bg-violet-clair font-medium text-violet-texte",
          tailles[taille],
          statut && `${epaisseur} ring-offset-2 ring-offset-white ${anneaux[statut]}`,
        )}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <span aria-hidden>{initiales(prenom, nom)}</span>
        )}
      </span>
      {presence && (
        <span
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-2 border-white",
            taille === "conv" || taille === "md" ? "h-3.5 w-3.5" : "h-2.5 w-2.5",
            presence === "en_ligne" ? "bg-vert" : "bg-white ring-2 ring-inset ring-vert",
          )}
          aria-label={presence === "en_ligne" ? "En ligne" : "Actif récemment"}
          role="img"
        />
      )}
    </span>
  );
}
