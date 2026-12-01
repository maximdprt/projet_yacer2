"use client";

import { useState } from "react";
import { GitBranch } from "lucide-react";
import { analyserUrlGithub, apercuGithub, cn } from "@/lib/utils";

/**
 * Carte de lien GitHub façon terminal (fond sombre, JetBrains Mono, owner/repo).
 * GitHub = des liens uniquement : aucun appel à l'API, rien n'est stocké.
 * L'image d'aperçu publique est chargée par le navigateur ; si elle ne charge pas,
 * la carte s'affiche sans image.
 */
export function CarteGithub({ url, compacte = false }: { url: string; compacte?: boolean }) {
  const [imageOk, setImageOk] = useState(true);
  const depot = analyserUrlGithub(url);
  const apercu = apercuGithub(url);
  if (!depot) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block overflow-hidden rounded-[12px] border border-[#30363d] bg-terminal text-terminal-texte transition-transform hover:-translate-y-0.5"
      aria-label={`Dépôt GitHub ${depot.owner}/${depot.repo} (ouvre GitHub dans un nouvel onglet)`}
    >
      {!compacte && apercu && imageOk && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={apercu}
          alt=""
          loading="lazy"
          onError={() => setImageOk(false)}
          className="aspect-[2/1] w-full border-b border-[#30363d] object-cover"
        />
      )}
      <div className={cn("flex items-center gap-2 font-mono", compacte ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm")}>
        <span className="flex gap-1" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
        </span>
        <span className="text-terminal-doux">$</span>
        <GitBranch className="h-3.5 w-3.5 text-terminal-doux" aria-hidden />
        <span className="truncate">
          <span className="text-terminal-doux">{depot.owner}/</span>
          <span className="font-medium group-hover:underline">{depot.repo}</span>
        </span>
        <span className="ml-auto shrink-0 text-xs text-terminal-doux">github.com ↗</span>
      </div>
    </a>
  );
}
