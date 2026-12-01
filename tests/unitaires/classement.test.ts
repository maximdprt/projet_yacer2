import { describe, expect, it } from "vitest";
import { classerOffres, distanceKm, evaluer, type CriteresMembre, type CriteresOffre, type Secteur } from "@/lib/regles/classement";

// Tests de la règle de classement (section 6), en TypeScript pur.
const SECTEURS: Secteur[] = [
  { code: "cybersecurite", nom: "Cybersécurité", voisins: ["reseaux", "web"] },
  { code: "web", nom: "Web", voisins: ["mobile", "data-ia", "cybersecurite"] },
  { code: "reseaux", nom: "Réseaux", voisins: ["cybersecurite", "robotique"] },
  { code: "jeux-video", nom: "Jeux vidéo", voisins: ["3d-motion", "mobile"] },
];
const LYON = { lat: 45.758, lng: 4.835 };
const VILLEURBANNE = { lat: 45.7707, lng: 4.8862 };
const PARIS = { lat: 48.8589, lng: 2.347 };

const lea: CriteresMembre = {
  secteurs: ["cybersecurite", "web"],
  ...LYON,
  mobilite_km: 50,
  regions_acceptees: [],
  recherche_contrats: ["alternance"],
  disponibilite: "2027-01-04",
  recos_par_secteur: { cybersecurite: 41 },
  actif: true,
  complet: true,
};
const offre = (o: Partial<CriteresOffre>): CriteresOffre => ({
  secteur: "cybersecurite", ...VILLEURBANNE, region: "Auvergne-Rhône-Alpes", mode: "site", type: "alternance", debut: "2027-01-04", ...o,
});

describe("distance (haversine)", () => {
  it("Lyon – Paris fait environ 392 km", () => {
    expect(distanceKm(LYON.lat, LYON.lng, PARIS.lat, PARIS.lng)).toBeCloseTo(392, -1);
  });
  it("renvoie null sans coordonnées", () => {
    expect(distanceKm(null, 1, 2, 3)).toBeNull();
  });
});

describe("évaluation d'une offre", () => {
  it("affiche les raisons comme des pastilles", () => {
    const e = evaluer(lea, offre({}), SECTEURS, undefined, true, "2026-12-01");
    expect(e.eliminee).toBe(false);
    expect(e.raisons).toEqual(["Cybersécurité", "4 km", "Alternance", "Dispo janvier", "41 recos en Cybersécurité"]);
  });

  it("donne 100 points au maximum", () => {
    const parfaite = evaluer({ ...lea, ...VILLEURBANNE, recos_par_secteur: { cybersecurite: 5000 } }, offre({}), SECTEURS);
    expect(parfaite.score).toBe(100);
  });

  it("écarte un type de contrat qui ne correspond pas", () => {
    expect(evaluer(lea, offre({ type: "cdi" }), SECTEURS).eliminee).toBe(true);
  });

  it("écarte une offre hors du rayon de mobilité…", () => {
    expect(evaluer(lea, offre({ ...PARIS, region: "Île-de-France" }), SECTEURS).eliminee).toBe(true);
  });

  it("… sauf en télétravail ou si la région est acceptée", () => {
    expect(evaluer(lea, offre({ ...PARIS, mode: "teletravail" }), SECTEURS).eliminee).toBe(false);
    expect(evaluer({ ...lea, regions_acceptees: ["Île-de-France"] }, offre({ ...PARIS, region: "Île-de-France" }), SECTEURS).eliminee).toBe(false);
  });

  it("compte 10 points pour un secteur voisin", () => {
    const voisin = evaluer({ ...lea, recos_par_secteur: {}, actif: false, complet: false, disponibilite: null }, offre({ secteur: "reseaux", mode: "teletravail" }), SECTEURS);
    expect(voisin.score).toBe(10 + 20);
    expect(voisin.raisons).toContain("Réseaux (voisin)");
  });

  it("plafonne les recommandations vers 1 000", () => {
    const base = { ...lea, actif: false, complet: false, disponibilite: null };
    const o = offre({ mode: "teletravail" });
    const sans = evaluer({ ...base, recos_par_secteur: {} }, o, SECTEURS).score;
    const mille = evaluer({ ...base, recos_par_secteur: { cybersecurite: 999 } }, o, SECTEURS).score;
    expect(mille - sans).toBeCloseTo(20, 4);
  });

  it("n'utilise que des critères professionnels (le type ne connaît ni âge, ni genre, ni photo)", () => {
    expect(Object.keys(lea).sort()).toEqual(
      ["actif", "complet", "disponibilite", "lat", "lng", "mobilite_km", "recherche_contrats", "recos_par_secteur", "regions_acceptees", "secteurs"].sort(),
    );
  });
});

describe("classement des offres", () => {
  it("met en tête l'offre la plus adaptée et retire les offres écartées", () => {
    const offres = [
      { id: "a", created_at: "2026-11-01", ...offre({ secteur: "jeux-video" }) },
      { id: "b", created_at: "2026-11-02", ...offre({}) },
      { id: "c", created_at: "2026-11-03", ...offre({ type: "stage" }) },
    ];
    expect(classerOffres(lea, offres, SECTEURS).map((o) => o.id)).toEqual(["b", "a"]);
  });

  it("départage les égalités par la date (la plus récente d'abord)", () => {
    const offres = [
      { id: "a", created_at: "2026-11-01", ...offre({}) },
      { id: "b", created_at: "2026-11-05", ...offre({}) },
    ];
    expect(classerOffres(lea, offres, SECTEURS).map((o) => o.id)).toEqual(["b", "a"]);
  });
});
