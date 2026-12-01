"use client";
import { useEffect, useState } from "react";
import { GitFork, Star } from "lucide-react";
import { depotGithub } from "@/lib/format";
import { lireGithub } from "@/lib/github-client";

type InfosDepot = { description: string | null; language: string | null; stargazers_count: number; forks_count: number; topics?: string[] };

// Couleurs des langages les plus courants (comme sur GitHub), pour le petit point devant le langage.
const COULEURS_LANGAGE: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Rust: "#dea584", "C++": "#f34b7d", C: "#555555",
  Go: "#00ADD8", Java: "#b07219", Kotlin: "#A97BFF", Swift: "#F05138", Dart: "#00B4AB", Ruby: "#701516",
  Svelte: "#ff3e00", "C#": "#178600", GDScript: "#355570", Shell: "#89e051", HTML: "#e34c26", Scala: "#c22d40",
};

/**
 * Carte « dépôt GitHub » façon terminal, affichée sous un post de projet qui n'a pas de média.
 * Les infos (description, langage, étoiles) viennent de l'API publique de GitHub, appelée DEPUIS LE
 * NAVIGATEUR du visiteur, sans jeton, avec un cache de 24 h (même règle que l'onglet GitHub du profil).
 * Si GitHub limite les requêtes, la carte reste lisible avec seulement « owner/repo ».
 */
export function CarteGithub({ url }: { url: string }) {
  const depot = depotGithub(url);
  const [infos, setInfos] = useState<InfosDepot | null>(null);

  useEffect(() => {
    if (!depot) return;
    let actif = true;
    lireGithub(`repos/${depot}`, (brut) => {
      const d = brut as InfosDepot;
      return { description: d.description, language: d.language, stargazers_count: d.stargazers_count, forks_count: d.forks_count, topics: (d.topics ?? []).slice(0, 3) };
    })
      .then((infos) => actif && setInfos(infos))
      .catch(() => {
        // Réseau ou limite GitHub : on garde la carte minimale.
      });
    return () => {
      actif = false;
    };
  }, [depot]);

  if (!depot) return null;
  const [owner, repo] = depot.split("/");

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group mt-3 block overflow-hidden rounded-[14px] bg-noir text-white ring-1 ring-noir transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
      aria-label={`Ouvrir le dépôt GitHub ${depot}`}
    >
      {/* Barre de fenêtre du terminal */}
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-white/25" aria-hidden />
        <span className="size-2.5 rounded-full bg-white/25" aria-hidden />
        <span className="size-2.5 rounded-full bg-accent" aria-hidden />
        <span className="ml-2 truncate font-mono text-[11.5px] text-white/55">~/projets/{repo}</span>
      </div>
      <div className="space-y-2 px-4 pb-4 pt-3 font-mono">
        <p className="truncate text-[12.5px] text-white/60">
          <span className="text-accent">$</span> git clone github.com/{depot}
        </p>
        <p className="truncate text-[18px] font-medium leading-tight tracking-tight">
          <span className="text-white/55">{owner}/</span>
          {repo}
        </p>
        {infos?.description ? (
          <p className="line-clamp-2 font-sans text-[13.5px] leading-snug text-white/80">{infos.description}</p>
        ) : (
          <p className="h-[18px] w-3/4 rounded bg-white/10" aria-hidden />
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[12px] text-white/70">
          {infos?.language && (
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: COULEURS_LANGAGE[infos.language] ?? "#a1a1aa" }} aria-hidden />
              {infos.language}
            </span>
          )}
          {infos && (
            <>
              <span className="flex items-center gap-1">
                <Star className="size-3.5" aria-hidden /> {infos.stargazers_count.toLocaleString("fr-FR")}
              </span>
              <span className="flex items-center gap-1">
                <GitFork className="size-3.5" aria-hidden /> {infos.forks_count.toLocaleString("fr-FR")}
              </span>
            </>
          )}
          {infos?.topics?.map((t) => (
            <span key={t} className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
              {t}
            </span>
          ))}
          <span className="ml-auto text-white/55 transition-colors group-hover:text-white">ouvrir ↗</span>
        </div>
      </div>
    </a>
  );
}
