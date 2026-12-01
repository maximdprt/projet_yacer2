// Lecture du contexte de la vue plein écran dans l'adresse :
// /regarder/[postId]?depuis=fil|profil|explorer&onglet=…&secteurs=…&secteur=…&lat=…&lng=…&rayon=…&auteur=…
import type { ContexteRegarder } from "@/lib/actions/regarder";

export function lireContexte(p: Record<string, string | string[] | undefined>): ContexteRegarder {
  const t = (cle: string) => (typeof p[cle] === "string" ? (p[cle] as string) : null);
  const n = (cle: string) => (t(cle) && !Number.isNaN(Number(t(cle))) ? Number(t(cle)) : null);
  const depuis = t("depuis");
  return {
    depuis: depuis === "profil" || depuis === "explorer" ? depuis : "fil",
    onglet: t("onglet") === "abonnements" ? "abonnements" : "decouvrir",
    secteurs: (t("secteurs") ?? "").split(",").filter(Boolean),
    secteur: t("secteur"),
    lat: n("lat"),
    lng: n("lng"),
    rayon: n("rayon"),
    auteur: t("auteur"),
  };
}

/** Paramètres d'adresse qui reproduisent le contexte (pour l'adresse de chaque post). */
export function contexteVersParams(c: ContexteRegarder): string {
  const p = new URLSearchParams({ depuis: c.depuis });
  if (c.depuis === "fil") p.set("onglet", c.onglet);
  if (c.secteurs.length) p.set("secteurs", c.secteurs.join(","));
  if (c.secteur) p.set("secteur", c.secteur);
  if (c.lat !== null && c.lng !== null && c.rayon !== null) {
    p.set("lat", String(c.lat));
    p.set("lng", String(c.lng));
    p.set("rayon", String(c.rayon));
  }
  if (c.auteur) p.set("auteur", c.auteur);
  return p.toString();
}

/** Page d'où l'on vient (fermeture quand la vue a été ouverte par un lien direct). */
export function pageDuContexte(c: ContexteRegarder, pseudoAuteur?: string): string {
  if (c.depuis === "profil" && pseudoAuteur) return `/in/${pseudoAuteur}`;
  if (c.depuis === "explorer") return c.secteur ? `/explorer?secteur=${c.secteur}` : "/explorer";
  const p = new URLSearchParams();
  if (c.onglet === "abonnements") p.set("onglet", "abonnements");
  if (c.secteurs.length) p.set("secteurs", c.secteurs.join(","));
  return `/accueil${p.toString() ? `?${p}` : ""}`;
}
