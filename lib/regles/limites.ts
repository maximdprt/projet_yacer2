// Règles pures (sans accès réseau ni base) utilisées par le worker.
// Elles sont faciles à tester et à expliquer.

import { DELAIS_TENTATIVES_MIN, MAX_TENTATIVES } from "@/lib/constantes";

/** Le quota quotidien est-il atteint ? (limite <= 0 = tout est bloqué) */
export function quotaAtteint(nb: number, limite: number): boolean {
  return nb >= limite;
}

/**
 * Délai avant la prochaine tentative, en minutes, selon le nombre de
 * tentatives déjà faites : 1, 5, 15, 60 puis 240 minutes.
 * Renvoie null quand il ne faut plus réessayer (5 échecs atteints).
 */
export function delaiProchaineTentative(tentatives: number): number | null {
  if (tentatives >= MAX_TENTATIVES) return null;
  const index = Math.max(0, Math.min(tentatives - 1, DELAIS_TENTATIVES_MIN.length - 1));
  return DELAIS_TENTATIVES_MIN[index];
}

/** Lit une limite numérique dans l'environnement, avec une valeur par défaut. */
export function lireLimite(nomVariable: string, defaut: number): number {
  const valeur = Number.parseInt(process.env[nomVariable] ?? "", 10);
  return Number.isFinite(valeur) && valeur >= 0 ? valeur : defaut;
}

/** Début du jour courant en UTC (les quotas se comptent par jour UTC). */
export function debutJourUtc(maintenant: Date = new Date()): Date {
  return new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate()));
}

/** Début du jour suivant en UTC (report d'une tâche bloquée par un quota). */
export function demainUtc(maintenant: Date = new Date()): Date {
  const d = debutJourUtc(maintenant);
  d.setUTCDate(d.getUTCDate() + 1);
  // Petit décalage pour ne pas tout relancer à la même seconde.
  d.setUTCMinutes(5);
  return d;
}
