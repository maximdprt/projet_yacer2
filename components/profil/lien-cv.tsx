import { FileText } from "lucide-react";

/** Lien vers le CV en ligne (ou CV de démo). Le CV déposé en PDF reste privé (voir l'espace entreprise). */
export function LienCv({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium">
      <FileText className="size-4" aria-hidden /> CV
    </a>
  );
}
