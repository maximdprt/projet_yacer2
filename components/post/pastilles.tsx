import { FolderGit2 } from "lucide-react";
import { depotGithub } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Secteur du post : pastille avec un point orange. */
export function PastilleSecteur({ nom, sombre = false, className }: { nom: string; sombre?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium",
        sombre ? "bg-white/15 text-white" : "border border-border bg-white text-noir",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
      {nom}
    </span>
  );
}

/** Lien GitHub façon terminal : « owner/repo » en monospace. Lien seulement, jamais d'appel à l'API. */
export function PastilleGithub({ url, sombre = false, className }: { url: string; sombre?: boolean; className?: string }) {
  const depot = depotGithub(url);
  if (!depot) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full px-2.5 font-mono text-[12px] transition-colors",
        sombre ? "bg-white/15 text-white hover:bg-white/25" : "bg-noir text-white hover:bg-noir/85",
        className,
      )}
    >
      <FolderGit2 className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{depot}</span>
    </a>
  );
}
