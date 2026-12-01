// Petites fonctions de formatage partagées (dates, libellés, médias).
import type { Contrat, ModeTravail, StatutCandidature } from "@/lib/types";

// L'app est déployée en France : toutes les dates sont affichées à l'heure de Paris, aussi bien
// sur le serveur (Vercel tourne en UTC) que dans le navigateur. Sinon le texte rendu par le serveur
// et celui du navigateur diffèrent (erreur d'hydratation de React).
export const FUSEAU = "Europe/Paris";

/** Jour au format AAAA-MM-JJ, à l'heure de Paris (pour comparer deux dates). */
export function jourParis(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-CA", { timeZone: FUSEAU });
}

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;
const JOUR = 24 * HEURE;

/** « à l'instant », « 12 min », « 3 h », « 2 j », « 3 sem », puis la date. */
export function ilYA(date: string | Date, maintenant = Date.now()): string {
  const ecart = maintenant - new Date(date).getTime();
  if (ecart < MINUTE) return "à l'instant";
  if (ecart < HEURE) return `${Math.floor(ecart / MINUTE)} min`;
  if (ecart < JOUR) return `${Math.floor(ecart / HEURE)} h`;
  if (ecart < 7 * JOUR) return `${Math.floor(ecart / JOUR)} j`;
  if (ecart < 30 * JOUR) return `${Math.floor(ecart / (7 * JOUR))} sem`;
  return dateCourte(date);
}

/** « 4 janv. 2027 » */
export function dateCourte(date: string | Date): string {
  return new Date(date).toLocaleDateString("fr-FR", { timeZone: FUSEAU, day: "numeric", month: "short", year: "numeric" });
}

/** « janvier 2027 » */
export function moisAnnee(date: string | Date): string {
  return new Date(date).toLocaleDateString("fr-FR", { timeZone: FUSEAU, month: "long", year: "numeric" });
}

/** « sept. 2027 » */
export function moisCourt(date: string | Date): string {
  return new Date(date).toLocaleDateString("fr-FR", { timeZone: FUSEAU, month: "short", year: "numeric" });
}

/** Heure de la messagerie (en monospace) : « 14:06 », « hier », « lun. », « 12/11 ». */
export function heureMessage(date: string | Date, maintenant = new Date()): string {
  const d = new Date(date);
  const memeJour = jourParis(d) === jourParis(maintenant);
  if (memeJour) return d.toLocaleTimeString("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" });
  const hier = new Date(maintenant.getTime() - JOUR);
  if (jourParis(d) === jourParis(hier)) return "hier";
  if (maintenant.getTime() - d.getTime() < 6 * JOUR) return d.toLocaleDateString("fr-FR", { timeZone: FUSEAU, weekday: "short" });
  return d.toLocaleDateString("fr-FR", { timeZone: FUSEAU, day: "2-digit", month: "2-digit" });
}

export function heureSeule(date: string | Date): string {
  return new Date(date).toLocaleTimeString("fr-FR", { timeZone: FUSEAU, hour: "2-digit", minute: "2-digit" });
}

/** Nombres compacts : 1 180 → « 1,2 k ». */
export function nombre(n: number): string {
  if (n < 1000) return String(n);
  return `${(n / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} k`;
}

export function pluriel(n: number, singulier: string, plurielForme = `${singulier}s`) {
  return `${n.toLocaleString("fr-FR")} ${n > 1 ? plurielForme : singulier}`;
}

export function initiales(prenom: string, nom?: string | null): string {
  return `${prenom.charAt(0)}${nom ? nom.charAt(0) : ""}`.toUpperCase();
}

export const LIBELLE_CONTRAT: Record<Contrat, string> = { alternance: "Alternance", stage: "Stage", cdi: "CDI" };
export const LIBELLE_MODE: Record<ModeTravail, string> = { site: "Sur site", hybride: "Hybride", teletravail: "Télétravail" };
export const LIBELLE_STATUT_CANDIDATURE: Record<StatutCandidature, string> = {
  envoyee: "Envoyée",
  vue: "Vue",
  discussion: "En discussion",
  entretien: "Entretien",
  retenue: "Retenue",
  non_retenue: "Non retenue",
};
/** Libellés côté recruteur (« Nouvelle » au lieu de « Envoyée »). */
export const LIBELLE_STATUT_RECRUTEUR: Record<StatutCandidature, string> = {
  envoyee: "Nouvelle",
  vue: "Nouvelle",
  discussion: "Contactée",
  entretien: "Entretien",
  retenue: "Retenue",
  non_retenue: "Non retenue",
};

/** « cherche une alternance, sept. 2027 » */
export function phraseRecherche(contrats: Contrat[], disponibilite: string | null): string | null {
  if (!contrats.length) return null;
  const quoi = contrats.map((c) => (c === "alternance" ? "une alternance" : c === "stage" ? "un stage" : "un CDI")).join(" ou ");
  return `cherche ${quoi}${disponibilite ? `, ${moisCourt(disponibilite)}` : ""}`;
}

/** URL d'un média : fichier statique de démo (« /demo/… ») ou objet du bucket public « medias ». */
export function urlMedia(chemin: string | null | undefined): string | null {
  if (!chemin) return null;
  if (chemin.startsWith("/") || chemin.startsWith("http")) return chemin;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/medias/${chemin}`;
}

/** « owner/repo » à partir d'un lien GitHub. */
export function depotGithub(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)\/?$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

/** Couleur de fond (en gris) d'un avatar sans photo, stable pour un même id. */
export function teinteAvatar(id: string): string {
  const teintes = ["#E4E4E7", "#D4D4D8", "#F4F4F5", "#A1A1AA"];
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return teintes[h % teintes.length];
}

/** Photo de profil par défaut (8 illustrations dans public/avatars-defaut), stable pour un même id. */
export function avatarParDefaut(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `/avatars-defaut/${(h % 8) + 1}.svg`;
}
