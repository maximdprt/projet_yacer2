// Ordre d'affichage des talents (section 8) : règles fixes, stables, sans IA.
// Ces tests vérifient la version TypeScript ; la même liste, triée par la fonction SQL
// talents(), doit donner le même ordre (vérifié en base par supabase/tests/ et en CI).
import { describe, expect, it } from "vitest";
import { comparerTalents, ordonnerTalents, REGLES_TALENTS, type ElementTri } from "@/lib/regles/ordre-talents";

const liste: ElementTri[] = [
  { id: "00000000-0000-4000-8000-000000000003", derniere_activite_at: "2026-11-30T10:00:00Z", created_at: "2026-11-01T00:00:00Z", nb_recommandations: 0 },
  { id: "00000000-0000-4000-8000-000000000001", derniere_activite_at: "2026-11-29T10:00:00Z", created_at: "2026-11-02T00:00:00Z", nb_recommandations: 2 },
  { id: "00000000-0000-4000-8000-000000000002", derniere_activite_at: "2026-11-30T10:00:00Z", created_at: "2026-11-03T00:00:00Z", nb_recommandations: 1 },
  { id: "00000000-0000-4000-8000-000000000004", derniere_activite_at: "2026-11-28T10:00:00Z", created_at: "2026-11-04T00:00:00Z", nb_recommandations: 2 },
  // Égalité parfaite avec le n° 3 sur la date d'activité et d'inscription : départagé par l'id.
  { id: "00000000-0000-4000-8000-000000000000", derniere_activite_at: "2026-11-30T10:00:00Z", created_at: "2026-11-01T00:00:00Z", nb_recommandations: 0 },
];

const ids = (l: ElementTri[]) => l.map((e) => e.id.slice(-1));

describe("« Plus récents » (par défaut)", () => {
  it("trie par dernière activité décroissante, puis inscription décroissante, puis id croissant", () => {
    expect(ids(ordonnerTalents(liste, "recents"))).toEqual(["2", "0", "3", "1", "4"]);
  });

  it("ignore le nombre de recommandations", () => {
    const sansRecos = liste.map((e) => ({ ...e, nb_recommandations: 0 }));
    expect(ids(ordonnerTalents(sansRecos, "recents"))).toEqual(ids(ordonnerTalents(liste, "recents")));
  });
});

describe("« Plus recommandés »", () => {
  it("trie par recommandations affichées décroissantes, puis dernière activité, puis inscription", () => {
    expect(ids(ordonnerTalents(liste, "recommandes"))).toEqual(["1", "4", "2", "0", "3"]);
  });
});

describe("stabilité", () => {
  it("donne le même ordre quel que soit l'ordre d'entrée", () => {
    const inverse = [...liste].reverse();
    const melange = [liste[2], liste[4], liste[0], liste[3], liste[1]];
    for (const tri of ["recents", "recommandes"] as const) {
      const attendu = ids(ordonnerTalents(liste, tri));
      expect(ids(ordonnerTalents(inverse, tri))).toEqual(attendu);
      expect(ids(ordonnerTalents(melange, tri))).toEqual(attendu);
    }
  });

  it("ne modifie pas la liste d'origine", () => {
    const copie = JSON.stringify(liste);
    ordonnerTalents(liste, "recommandes");
    expect(JSON.stringify(liste)).toBe(copie);
  });

  it("la comparaison est antisymétrique et nulle seulement pour un même élément", () => {
    const cmp = comparerTalents("recommandes");
    for (const a of liste) {
      for (const b of liste) {
        if (a === b) expect(cmp(a, b)).toBe(0);
        else expect(Math.sign(cmp(a, b))).toBe(-Math.sign(cmp(b, a)));
      }
    }
  });
});

describe("transparence", () => {
  it("les règles affichées mentionnent l'absence d'IA et les deux tris", () => {
    expect(REGLES_TALENTS.sansIA).toMatch(/aucune IA/i);
    expect(REGLES_TALENTS.recents).toMatch(/Plus récents/);
    expect(REGLES_TALENTS.recommandes).toMatch(/Plus recommandés/);
  });
});
