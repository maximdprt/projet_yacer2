// Classement des offres et des candidats (cadrage, section 6) : des règles fixes,
// écrites et publiées sur /comment-ca-marche. Aucune IA, aucune donnée sensible.
// C'est la copie exacte, en TypeScript pur, de la fonction SQL prive.evaluer()
// (supabase/migrations/…_sezam_04_offres.sql). Un test vérifie que les deux donnent le même ordre.

/** Poids de chaque critère (table reglages_classement). */
export type Poids = {
  secteur: number;
  secteur_voisin: number;
  distance: number;
  disponibilite: number;
  recos: number;
  recos_plafond: number;
  activite: number;
  complet: number;
};

export const POIDS_PAR_DEFAUT: Poids = {
  secteur: 30,
  secteur_voisin: 10,
  distance: 20,
  disponibilite: 15,
  recos: 20,
  recos_plafond: 1000,
  activite: 10,
  complet: 5,
};

/** Critères professionnels d'un membre. Jamais : âge, genre, photo, nationalité, adresse. */
export type CriteresMembre = {
  secteurs: string[];
  lat: number | null;
  lng: number | null;
  mobilite_km: number | null;
  regions_acceptees: string[];
  recherche_contrats: string[];
  disponibilite: string | null; // AAAA-MM-JJ
  recos_par_secteur: Record<string, number>;
  actif: boolean; // post, commentaire ou connexion de moins de 30 jours
  complet: boolean; // CV, GitHub et au moins 1 projet
};

/** Critères d'une offre (ou d'une recherche de talents). */
export type CriteresOffre = {
  secteur: string | null;
  lat: number | null;
  lng: number | null;
  region: string | null;
  mode: "site" | "hybride" | "teletravail";
  type: "alternance" | "stage" | "cdi" | null;
  debut: string | null; // AAAA-MM-JJ
};

export type Secteur = { code: string; nom: string; voisins: string[] };

export type Evaluation = { eliminee: boolean; score: number; raisons: string[]; distance: number | null };

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const LIBELLES_CONTRAT = { alternance: "Alternance", stage: "Stage", cdi: "CDI" } as const;

/** Distance en km entre deux points (formule de haversine), comme public.distance_km() en SQL. */
export function distanceKm(lat1: number | null, lng1: number | null, lat2: number | null, lng2: number | null): number | null {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/**
 * Évalue un membre face à une offre.
 * @param appliquerFiltres false pour les candidats d'une offre (on n'écarte personne).
 * @param aujourdhui date du jour (AAAA-MM-JJ), pour « Dispo maintenant ».
 */
export function evaluer(
  m: CriteresMembre,
  o: CriteresOffre,
  secteurs: Secteur[],
  poids: Poids = POIDS_PAR_DEFAUT,
  appliquerFiltres = true,
  aujourdhui = new Date().toISOString().slice(0, 10),
): Evaluation {
  let eliminee = false;
  let score = 0;
  const raisons: string[] = [];
  const distance = distanceKm(m.lat, m.lng, o.lat, o.lng);
  const rayon = m.mobilite_km ?? 30;

  // Filtres éliminatoires : type de contrat, puis distance (sauf télétravail ou région acceptée)
  if (appliquerFiltres) {
    if (o.type && m.recherche_contrats.length > 0 && !m.recherche_contrats.includes(o.type)) eliminee = true;
    if (o.mode !== "teletravail" && distance !== null && distance > rayon && !(o.region && m.regions_acceptees.includes(o.region))) {
      eliminee = true;
    }
  }

  // 1. Secteur : identique (30) ou voisin (10)
  const nomSecteur = secteurs.find((s) => s.code === o.secteur)?.nom ?? o.secteur ?? "";
  if (o.secteur) {
    if (m.secteurs.includes(o.secteur)) {
      score += poids.secteur;
      raisons.push(nomSecteur);
    } else if (secteurs.some((s) => m.secteurs.includes(s.code) && s.voisins.includes(o.secteur!))) {
      score += poids.secteur_voisin;
      raisons.push(`${nomSecteur} (voisin)`);
    }
  }

  // 2. Distance : 20 points dans le rayon, dégressif jusqu'à 0 à la limite
  if (o.mode === "teletravail") {
    score += poids.distance;
    raisons.push("Télétravail");
  } else if (distance !== null && distance <= rayon) {
    score += poids.distance * (1 - distance / Math.max(rayon, 1));
    raisons.push(distance < 1 ? "< 1 km" : `${Math.round(distance)} km`);
  }

  // 3. Type de contrat (raison affichée ; c'est un filtre, pas des points)
  if (o.type && m.recherche_contrats.includes(o.type)) raisons.push(LIBELLES_CONTRAT[o.type]);

  // 4. Disponibilité compatible avec la date de début
  if (m.disponibilite && o.debut && m.disponibilite <= o.debut) {
    score += poids.disponibilite;
    raisons.push(m.disponibilite <= aujourdhui ? "Dispo maintenant" : `Dispo ${MOIS[Number(m.disponibilite.slice(5, 7)) - 1]}`);
  }

  // 5. Recommandations dans le secteur : 20 × min(1, log10(1 + n) / log10(plafond))
  if (o.secteur) {
    const n = m.recos_par_secteur[o.secteur] ?? 0;
    if (n > 0) {
      score += poids.recos * Math.min(1, Math.log10(1 + n) / Math.log10(Math.max(poids.recos_plafond, 10)));
      raisons.push(`${n} recos en ${nomSecteur}`);
    }
  }

  // 6. Activité récente, 7. profil complet
  if (m.actif) score += poids.activite;
  if (m.complet) score += poids.complet;

  return { eliminee, score: Math.round(score * 1e4) / 1e4, raisons, distance };
}

/** Classe des offres pour un membre (onglet « Faites pour moi »), comme classer_offres() en SQL. */
export function classerOffres<T extends CriteresOffre & { id: string; created_at: string }>(
  m: CriteresMembre,
  offres: T[],
  secteurs: Secteur[],
  poids: Poids = POIDS_PAR_DEFAUT,
  aujourdhui?: string,
): (T & Evaluation)[] {
  return offres
    .map((o) => ({ ...o, ...evaluer(m, o, secteurs, poids, true, aujourdhui) }))
    .filter((o) => !o.eliminee)
    .sort((a, b) => b.score - a.score || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
}
