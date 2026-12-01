// Pages publiques (lisibles sans compte) et version mobile 390 px (étape 12 du plan).
import { expect, test } from "@playwright/test";

// Projet de démo connu (supabase/seed.sql). Surchargeable par variable d'environnement.
const PROJET_DEMO = process.env.E2E_PROJET_ID || "60000000-0000-4000-8000-000000000001";

test("l'accueil répond et affiche la promesse", async ({ page }) => {
  const reponse = await page.goto("/");
  expect(reponse?.status()).toBeLessThan(400);
  await expect(page.getByText("Un projet relu", { exact: false }).first()).toBeVisible();
});

test("« Comment ça marche » publie les règles des talents et l'absence d'IA", async ({ page }) => {
  await page.goto("/comment-ca-marche");
  const section = page.locator("#talents");
  await expect(section).toBeVisible();
  await expect(section).toContainText("Plus récents");
  await expect(section).toContainText("Plus recommandés");
  await expect(page.getByText(/aucune IA/i).first()).toBeVisible();
});

test("une page projet de démo est lisible déconnecté, avec sa carte GitHub", async ({ page }) => {
  const reponse = await page.goto(`/projet/${PROJET_DEMO}`);
  expect(reponse?.status()).toBeLessThan(400);
  await expect(page.locator("a[href^='https://github.com/']").first()).toBeVisible();
});

test("les pages légales répondent et portent la mention juriste", async ({ page }) => {
  for (const chemin of ["/regles", "/confidentialite", "/mentions-legales"]) {
    const reponse = await page.goto(chemin);
    expect(reponse?.status(), chemin).toBeLessThan(400);
    await expect(page.getByText(/à faire valider par un juriste/i).first()).toBeVisible();
  }
});

test.describe("mobile 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("l'accueil tient sur une colonne, sans défilement horizontal", async ({ page }) => {
    await page.goto("/");
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(largeur).toBeLessThanOrEqual(390);
  });

  test("la page projet est lisible sur mobile", async ({ page }) => {
    await page.goto(`/projet/${PROJET_DEMO}`);
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(largeur).toBeLessThanOrEqual(390);
  });
});
