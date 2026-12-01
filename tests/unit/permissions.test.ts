// Permissions (miroir documenté des fonctions SQL peut_ouvrir_porte et talents()).
// La base reste la seule autorité ; ces fonctions décident seulement d'afficher un bouton.
import { describe, expect, it } from "vitest";
import { peutRecommander, peutVoirTalents } from "@/lib/regles/permissions";

const pro = { id: "pro", statut: "en_poste" as const, pro_verifie: true };
const projet = { auteur_id: "junior" };

describe("peutRecommander (porte n° 1 et n° 2)", () => {
  it("autorise un pro vérifié, en poste, qui a commenté ce projet", () => {
    expect(peutRecommander(pro, projet, true)).toBe(true);
  });

  it("refuse un pro qui n'a pas commenté ce projet", () => {
    expect(peutRecommander(pro, projet, false)).toBe(false);
  });

  it("refuse un membre sans badge Pro vérifié", () => {
    expect(peutRecommander({ ...pro, pro_verifie: false }, projet, true)).toBe(false);
  });

  it("refuse un membre qui n'est pas en poste", () => {
    expect(peutRecommander({ ...pro, statut: "en_recherche" }, projet, true)).toBe(false);
  });

  it("refuse l'auteur du projet et un visiteur déconnecté", () => {
    expect(peutRecommander({ ...pro, id: "junior" }, projet, true)).toBe(false);
    expect(peutRecommander(null, projet, true)).toBe(false);
  });
});

describe("peutVoirTalents", () => {
  it("ouvre la page aux membres en poste qui recrutent", () => {
    expect(peutVoirTalents({ statut: "en_poste", recrute: true })).toBe(true);
  });

  it("la ferme aux autres", () => {
    expect(peutVoirTalents({ statut: "en_poste", recrute: false })).toBe(false);
    expect(peutVoirTalents({ statut: "en_recherche", recrute: false })).toBe(false);
    expect(peutVoirTalents(null)).toBe(false);
  });
});
