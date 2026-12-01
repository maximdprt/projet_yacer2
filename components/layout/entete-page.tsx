import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** En-tête collant d'une page : retour facultatif, titre, actions à droite. */
export function EntetePage({
  titre,
  retour,
  actions,
  className,
  mono = false,
}: {
  titre: React.ReactNode;
  retour?: string;
  actions?: React.ReactNode;
  className?: string;
  mono?: boolean;
}) {
  return (
    <header className={cn("sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-white/95 px-3 backdrop-blur", className)}>
      {retour && (
        <Link href={retour} aria-label="Retour" className="-ml-1 flex size-11 items-center justify-center rounded-full hover:bg-gris-100">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
      )}
      <h1 className={cn("min-w-0 flex-1 truncate text-[17px] font-semibold text-noir", !retour && "pl-1", mono && "font-mono text-[15px] font-medium")}>
        {titre}
      </h1>
      {actions && <div className="flex items-center gap-1">{actions}</div>}
    </header>
  );
}
