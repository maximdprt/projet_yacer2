// Formats de date de la messagerie, comme LinkedIn.

function memeJour(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Date de la liste : l'heure si c'est aujourd'hui, le jour si c'est cette semaine, sinon « 30 nov. ». */
export function dateListe(iso: string | null, maintenant = new Date()) {
  if (!iso) return "";
  const d = new Date(iso);
  if (memeJour(d, maintenant)) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const jours = (maintenant.getTime() - d.getTime()) / 86_400_000;
  if (jours < 7) return d.toLocaleDateString("fr-FR", { weekday: "short" });
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: d.getFullYear() === maintenant.getFullYear() ? undefined : "numeric",
  });
}

/** Séparateur de jour dans une discussion : « Aujourd'hui », « Hier », « 30 nov. ». */
export function libelleJour(iso: string, maintenant = new Date()) {
  const d = new Date(iso);
  if (memeJour(d, maintenant)) return "Aujourd'hui";
  const hier = new Date(maintenant);
  hier.setDate(hier.getDate() - 1);
  if (memeJour(d, hier)) return "Hier";
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: d.getFullYear() === maintenant.getFullYear() ? undefined : "numeric",
  });
}

/** Heure courte « 14:05 ». */
export function heure(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

/** Clé de jour pour regrouper les messages. */
export function cleJour(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
