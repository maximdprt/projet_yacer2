// Smoke test minimal, lancé après chaque déploiement (smoke.yml).
// Le parcours du RAT complet (connexion par lien généré côté serveur, publication,
// commentaire, recommandation, accord) reste à écrire : voir RAPPORT_FINAL.md.
import { expect, test } from "@playwright/test";

// Projet de démo connu (supabase/seed.sql). Surchargeable par variable d'environnement.
const PROJET_DEMO = process.env.SMOKE_PROJET_ID || "60000000-0000-4000-8000-000000000001";

test("l'accueil répond et affiche la promesse", async ({ page }) => {
  const reponse = await page.goto("/");
  expect(reponse?.status()).toBeLessThan(400);
  await expect(page.getByText("Un projet relu", { exact: false }).first()).toBeVisible();
});

test("la page « Comment ça marche » expose les règles de tri des talents", async ({ page }) => {
  await page.goto("/comment-ca-marche");
  const section = page.locator("#talents");
  await expect(section).toBeVisible();
  await expect(section).toContainText("Plus récents");
  await expect(section).toContainText("Plus recommandés");
  await expect(section).toContainText("Aucune IA");
});

test("une page projet de démo est lisible sans être connecté", async ({ page }) => {
  const reponse = await page.goto(`/p/${PROJET_DEMO}`);
  expect(reponse?.status()).toBeLessThan(400);
  await expect(page.locator("a[href^='https://github.com/']").first()).toBeVisible();
});

test("les pages légales répondent", async ({ page }) => {
  for (const chemin of ["/regles", "/confidentialite", "/mentions-legales"]) {
    const reponse = await page.goto(chemin);
    expect(reponse?.status(), chemin).toBeLessThan(400);
    await expect(page.getByText("à faire valider par un juriste", { exact: false })).toBeVisible();
  }
});
