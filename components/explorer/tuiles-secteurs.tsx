import Link from "next/link";
import { Bot, BrainCircuit, Box, Gamepad2, Globe, Network, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import type { Secteur } from "@/lib/types";

// Une icône par secteur (codes de la table secteurs).
const ICONES: Record<string, LucideIcon> = {
  "jeux-video": Gamepad2,
  cybersecurite: ShieldCheck,
  web: Globe,
  "data-ia": BrainCircuit,
  "3d-motion": Box,
  reseaux: Network,
  mobile: Smartphone,
  robotique: Bot,
};

/**
 * Grille des 8 secteurs d'Explorer (section 5.5). Toucher une tuile ouvre la liste
 * des projets du secteur, puis la vue plein écran.
 */
export function TuilesSecteurs({ secteurs, nbParSecteur }: { secteurs: Secteur[]; nbParSecteur: Record<string, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {secteurs.map((s) => {
        const Icone = ICONES[s.code] ?? Globe;
        const nb = nbParSecteur[s.code] ?? 0;
        return (
          <li key={s.code}>
            <Link
              href={`/explorer?secteur=${s.code}`}
              className="group flex min-h-[92px] flex-col justify-between rounded-[14px] border border-border bg-white p-3.5 transition-colors hover:border-noir"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-noir text-white transition-transform group-hover:scale-105">
                <Icone className="size-[18px]" aria-hidden />
              </span>
              <span>
                <span className="block text-[14px] font-semibold leading-tight text-noir">{s.nom}</span>
                <span className="block text-[12px] text-gris-500">
                  {nb} projet{nb > 1 ? "s" : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
