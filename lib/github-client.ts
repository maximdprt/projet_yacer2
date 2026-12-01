// Lecture de l'API publique de GitHub DEPUIS LE NAVIGATEUR du visiteur (sans jeton), avec un cache
// de 24 h dans le navigateur (cadrage, section 1). Utilisé par l'onglet GitHub du profil et par la
// carte de dépôt des posts. Les erreurs (limite de GitHub, réseau) sont renvoyées en clair.

const DUREE_CACHE = 24 * 60 * 60 * 1000; // 24 h

/** Lit l'adresse dans le cache local, sinon la demande à GitHub et la met en cache. */
export async function lireGithub<T>(chemin: string, transformer: (brut: unknown) => T): Promise<T> {
  const cle = `sezam:gh:${chemin.toLowerCase()}`;
  try {
    const cache = JSON.parse(localStorage.getItem(cle) ?? "null") as { quand: number; valeur: T } | null;
    if (cache && Date.now() - cache.quand < DUREE_CACHE) return cache.valeur;
  } catch {
    // cache illisible : on recharge
  }
  const r = await fetch(`https://api.github.com/${chemin}`, { headers: { Accept: "application/vnd.github+json" } });
  if (r.status === 404) throw new Error("Introuvable sur GitHub.");
  if (r.status === 403 || r.status === 429) throw new Error("GitHub limite les requêtes : réessaie dans une heure.");
  if (!r.ok) throw new Error("GitHub ne répond pas.");
  const valeur = transformer(await r.json());
  try {
    localStorage.setItem(cle, JSON.stringify({ quand: Date.now(), valeur }));
  } catch {
    // stockage plein ou interdit : tant pis pour le cache
  }
  return valeur;
}
