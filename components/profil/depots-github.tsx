"use client";
import { useEffect, useState } from "react";
import { FolderGit2, Star } from "lucide-react";
import { lireGithub } from "@/lib/github-client";

type Depot = { id: number; name: string; html_url: string; description: string | null; language: string | null; stargazers_count: number; fork: boolean };

/**
 * Onglet GitHub : dépôts publics récupérés avec l'API publique de GitHub DEPUIS LE NAVIGATEUR
 * du visiteur (sans jeton), avec un cache de 24 h dans le navigateur (section 1).
 */
export function DepotsGithub({ pseudo, demo }: { pseudo: string | null; demo: boolean }) {
  const [depots, setDepots] = useState<Depot[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    if (!pseudo) return;
    let actif = true;
    lireGithub(`users/${encodeURIComponent(pseudo)}/repos?sort=updated&per_page=12`, (brut) =>
      (brut as Depot[]).filter((d) => !d.fork).sort((a, b) => b.stargazers_count - a.stargazers_count),
    )
      .then((liste) => actif && setDepots(liste))
      .catch((e: Error) => actif && setErreur(e.message.startsWith("Introuvable") ? "Compte GitHub introuvable." : e.message));
    return () => {
      actif = false;
    };
  }, [pseudo]);

  if (!pseudo) return <p className="px-4 py-12 text-center text-[14px] text-gris-500">Pas de compte GitHub renseigné.</p>;

  return (
    <div className="p-4">
      {demo && (
        <p className="mb-3 rounded-xl bg-gris-100 px-3 py-2 text-[12.5px] text-gris-600">
          Profil de démonstration : on affiche les dépôts publics de l&apos;organisation open source « {pseudo} ».
        </p>
      )}
      {erreur && <p className="py-8 text-center text-[14px] text-gris-500">{erreur}</p>}
      {!erreur && depots === null && (
        <ul className="space-y-2" aria-label="Chargement des dépôts">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-[74px] animate-pulse rounded-xl bg-gris-100" />
          ))}
        </ul>
      )}
      {depots && depots.length === 0 && <p className="py-8 text-center text-[14px] text-gris-500">Aucun dépôt public.</p>}
      {depots && (
        <ul className="space-y-2">
          {depots.map((d) => (
            <li key={d.id}>
              <a href={d.html_url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-border p-3 hover:border-noir">
                <p className="flex items-center gap-1.5 font-mono text-[13.5px] font-medium">
                  <FolderGit2 className="size-4 shrink-0" aria-hidden /> <span className="truncate">{d.name}</span>
                </p>
                {d.description && <p className="mt-1 line-clamp-2 text-[13px] text-gris-600">{d.description}</p>}
                <p className="mt-1.5 flex items-center gap-3 text-[12px] text-gris-500">
                  {d.language && (
                    <span className="flex items-center gap-1">
                      <span className="size-2 rounded-full bg-noir" aria-hidden /> {d.language}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Star className="size-3.5" aria-hidden /> {d.stargazers_count.toLocaleString("fr-FR")}
                  </span>
                </p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
