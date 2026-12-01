import { avatarGithub, cn, initiales } from "@/lib/utils";

const tailles = { sm: "h-8 w-8 text-xs", md: "h-12 w-12 text-sm", lg: "h-24 w-24 text-2xl", xl: "h-32 w-32 text-3xl" };

/**
 * Avatar : celui de GitHub (https://github.com/<pseudo>.png), sinon les initiales.
 * Aucune photo n'est stockée sur la plateforme (données minimales).
 */
export function Avatar({
  prenom,
  nom,
  githubPseudo,
  taille = "md",
  className,
}: {
  prenom: string;
  nom: string;
  githubPseudo?: string | null;
  taille?: keyof typeof tailles;
  className?: string;
}) {
  const url = avatarGithub(githubPseudo, taille === "sm" ? 64 : 200);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-clair font-medium text-violet-texte",
        tailles[taille],
        className,
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span aria-hidden>{initiales(prenom, nom)}</span>
      )}
    </span>
  );
}
