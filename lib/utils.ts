import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Fusionne des classes Tailwind (convention shadcn/ui). */
export function cn(...entrees: ClassValue[]) {
  return twMerge(clsx(entrees));
}

/** « Karim B. » : nom court affiché dans les notifications et les consentements. */
export function nomCourt(prenom: string, nom: string) {
  return `${prenom} ${nom.charAt(0).toUpperCase()}.`;
}

/** Nom complet « Karim Benali ». */
export function nomComplet(p: { prenom: string; nom: string }) {
  return `${p.prenom} ${p.nom}`;
}

/** Initiales pour l'avatar de secours. */
export function initiales(prenom: string, nom: string) {
  return (prenom.charAt(0) + nom.charAt(0)).toUpperCase();
}

/** Avatar GitHub (aucune photo stockée chez nous). */
export function avatarGithub(pseudo: string | null | undefined, taille = 96) {
  return pseudo ? `https://github.com/${encodeURIComponent(pseudo)}.png?size=${taille}` : null;
}

/** Découpe une URL GitHub en { owner, repo } (ou null). */
export function analyserUrlGithub(url: string): { owner: string; repo: string } | null {
  const m = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/.exec(url.trim());
  return m ? { owner: m[1], repo: m[2] } : null;
}

/** Image d'aperçu générée par GitHub (on n'héberge rien, T1). */
export function apercuGithub(url: string) {
  const r = analyserUrlGithub(url);
  return r ? `https://opengraph.githubassets.com/1/${r.owner}/${r.repo}` : null;
}

/** Date relative courte en français : « à l'instant », « il y a 3 h », « 12 mars ». */
export function dateRelative(iso: string, maintenant: Date = new Date()) {
  const d = new Date(iso);
  const s = Math.round((maintenant.getTime() - d.getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: d.getFullYear() === maintenant.getFullYear() ? undefined : "numeric" });
}

/** Date courte « 12/03/2026 ». */
export function dateCourte(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString("fr-FR") : "";
}

/** Transforme une saisie « react, node , postgres » en tableau propre, sans doublons. */
export function versListe(texte: string | null | undefined, max = 15): string[] {
  if (!texte) return [];
  return texte
    .split(",")
    .map((t) => t.trim().slice(0, 40))
    .filter((t, i, tab) => t && tab.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i)
    .slice(0, max);
}

/** Échappe l'antislash, % et _ pour une recherche ILIKE. */
export function echapperIlike(texte: string) {
  return texte.replace(/[\\%_]/g, (c) => "\\" + c);
}
