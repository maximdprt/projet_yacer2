// Règles pures du worker : quotas et délais de nouvelle tentative (section 10.A).
import { afterEach, describe, expect, it } from "vitest";
import { debutJourUtc, delaiProchaineTentative, demainUtc, lireLimite, quotaAtteint } from "@/lib/regles/limites";

describe("quotaAtteint", () => {
  it("bloque à partir de la limite", () => {
    expect(quotaAtteint(399, 400)).toBe(false);
    expect(quotaAtteint(400, 400)).toBe(true);
    expect(quotaAtteint(0, 0)).toBe(true);
  });
});

describe("delaiProchaineTentative", () => {
  it("retente après 1, 5, 15 puis 60 minutes", () => {
    expect([1, 2, 3, 4].map(delaiProchaineTentative)).toEqual([1, 5, 15, 60]);
  });

  it("arrête après 5 échecs (la tâche passe en échec et alerte l'équipe)", () => {
    expect(delaiProchaineTentative(5)).toBeNull();
    expect(delaiProchaineTentative(8)).toBeNull();
  });
});

describe("lireLimite", () => {
  const ancien = process.env.EMAIL_DAILY_LIMIT;
  afterEach(() => {
    if (ancien === undefined) delete process.env.EMAIL_DAILY_LIMIT;
    else process.env.EMAIL_DAILY_LIMIT = ancien;
  });

  it("lit la variable d'environnement", () => {
    process.env.EMAIL_DAILY_LIMIT = "250";
    expect(lireLimite("EMAIL_DAILY_LIMIT", 400)).toBe(250);
  });

  it("garde la valeur par défaut si la variable est absente ou invalide", () => {
    delete process.env.EMAIL_DAILY_LIMIT;
    expect(lireLimite("EMAIL_DAILY_LIMIT", 400)).toBe(400);
    process.env.EMAIL_DAILY_LIMIT = "abc";
    expect(lireLimite("EMAIL_DAILY_LIMIT", 400)).toBe(400);
  });
});

describe("jours UTC (quotas quotidiens)", () => {
  it("calcule le début du jour et le report au lendemain", () => {
    const maintenant = new Date("2026-12-01T22:30:00Z");
    expect(debutJourUtc(maintenant).toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(demainUtc(maintenant).toISOString()).toBe("2026-12-02T00:05:00.000Z");
  });
});
