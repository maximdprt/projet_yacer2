import { expect, test } from "@playwright/test";
import { capturer, pageConnectee } from "./outils";
import { balayer, doubleToucher } from "./tactile";

// Vue plein écran façon TikTok, en tactile simulé (390 × 844) puis au clavier (1440).
const POST_CARROUSEL = "60000000-0000-4000-8000-000000000005"; // Malik : 3 images

test("téléphone : balayages, double toucher, fermeture au même endroit du fil", async ({ browser }) => {
  const page = await pageConnectee(browser, "etudiant", 390);

  // On descend un peu dans le fil, puis on ouvre le 2e post avec ⤢.
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(500);
  const boutons = page.getByRole("button", { name: "Ouvrir en plein écran" });
  await boutons.nth(2).click();
  await page.waitForURL(/\/regarder\//);
  // Position du fil au moment de l'ouverture (le clic fait défiler jusqu'au bouton).
  const scrollAvant = await page.evaluate(() => window.scrollY);
  const premierId = page.url().split("/regarder/")[1].split("?")[0];
  await expect(page.getByRole("dialog")).toBeVisible();
  await capturer(page, "plein-ecran", "plein-ecran");

  // Balayer vers le haut → post suivant.
  await balayer(page, { x: 195, y: 620 }, { x: 195, y: 220 });
  await page.waitForTimeout(900);
  const deuxiemeId = page.url().split("/regarder/")[1].split("?")[0];
  expect(deuxiemeId).not.toBe(premierId);
  await capturer(page, "plein-ecran", "plein-ecran-suivant");

  // Double toucher → J'aime (le compteur augmente, un cœur apparaît).
  const compteur = page.getByTestId("compteur-jaime").first();
  const boutonJaime = page.getByRole("dialog").getByRole("button", { name: "J'aime", exact: true }).first();
  // Si le post est déjà aimé (lancement précédent), on retire d'abord le J'aime.
  if ((await boutonJaime.getAttribute("aria-pressed")) === "true") {
    await boutonJaime.click();
    await expect(boutonJaime).toHaveAttribute("aria-pressed", "false");
  }
  const avant = Number((await compteur.textContent()) ?? "0");
  await doubleToucher(page, 160, 400);
  await expect(page.getByTestId("coeur")).toBeVisible();
  await capturer(page, "plein-ecran", "double-toucher");
  await expect(compteur).toHaveText(String(avant + 1));

  // Balayer vers le bas depuis le haut de l'écran → fermeture, retour au même endroit du fil.
  await balayer(page, { x: 195, y: 90 }, { x: 195, y: 600 });
  await page.waitForURL(/\/accueil/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const scrollApres = await page.evaluate(() => window.scrollY);
  expect(Math.abs(scrollApres - scrollAvant), `défilement avant ${scrollAvant}, après ${scrollApres}`).toBeLessThan(80);
  await capturer(page, "plein-ecran", "retour-fil");
});

test("téléphone : balayer à droite fait défiler les images d'un carrousel", async ({ browser }) => {
  const page = await pageConnectee(browser, "etudiant", 390);
  await page.goto(`/regarder/${POST_CARROUSEL}?depuis=fil&onglet=decouvrir`);
  const points = page.getByTestId("points-carrousel");
  await expect(points).toHaveAttribute("data-index", "0");
  await balayer(page, { x: 320, y: 420 }, { x: 60, y: 425 }, 250);
  await expect(points).toHaveAttribute("data-index", "1");
  await capturer(page, "plein-ecran", "carrousel-image-2");
});

test("ordinateur : fenêtre centrée, flèches et Échap", async ({ browser }) => {
  const page = await pageConnectee(browser, "etudiant", 1440);
  await page.getByRole("button", { name: "Ouvrir en plein écran" }).first().click();
  await page.waitForURL(/\/regarder\//);
  const premierId = page.url().split("/regarder/")[1].split("?")[0];
  await capturer(page, "plein-ecran", "fenetre");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(900);
  expect(page.url()).not.toContain(premierId);
  await capturer(page, "plein-ecran", "fenetre-suivant");
  await page.keyboard.press("Escape");
  await page.waitForURL(/\/accueil/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
