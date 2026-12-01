import { expect, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";

// Comptes de démo : l'app ouvre directement le compte de Léa (aucun écran de connexion) ;
// on passe aux autres comptes par Réglages → « Compte de démonstration ».
export const COMPTES = {
  etudiant: "Léa Martin",
  recruteur: "Karim Brahimi",
  ecole: "Camille Durand",
} as const;
export type Compte = keyof typeof COMPTES;

/** Les deux tailles des captures (règle n° 1) : téléphone tactile 390 × 844, ordinateur 1440 × 900. */
export const TAILLES = [390, 1440] as const;

export function optionsContexte(largeur: number): BrowserContextOptions {
  return largeur < 600
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
    : { viewport: { width: largeur, height: 900 } };
}

/** Ouvre une page non connectée. */
export async function pageVisiteur(browser: Browser, largeur: number): Promise<Page> {
  const contexte = await browser.newContext(optionsContexte(largeur));
  const page = await contexte.newPage();
  surveillerErreurs(page);
  return page;
}

/** Ouvre l'app avec un compte de démo (entrée directe, puis changement de compte si besoin). */
export async function pageConnectee(browser: Browser, compte: Compte, largeur: number): Promise<Page> {
  const page = await pageVisiteur(browser, largeur);
  await page.goto("/accueil");
  await page.waitForURL("**/accueil**");
  if (compte !== "etudiant") {
    await page.goto("/reglages");
    await page.getByRole("button", { name: new RegExp(COMPTES[compte]) }).click();
    await page.waitForURL(compte === "recruteur" ? "**/entreprise**" : "**/ecole**");
  }
  // On attend que la page soit interactive (hydratée) avant de cliquer.
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  return page;
}

/** Les erreurs de la console du navigateur font échouer la capture (règle n° 1). */
export function surveillerErreurs(page: Page) {
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("favicon")) erreurs.push(m.text());
  });
  (page as Page & { erreurs: string[] }).erreurs = erreurs;
}

/**
 * Capture dans captures/<etape>/<nom>-<largeur>.png, puis vérifie l'absence d'erreur console.
 * Par défaut : la zone visible, comme l'utilisateur la voit.
 */
export async function capturer(page: Page, etape: string, nom: string, pleinePage = false) {
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  const largeur = page.viewportSize()?.width ?? 1440;
  await page.screenshot({ path: `captures/${etape}/${nom}-${largeur}.png`, fullPage: pleinePage });
  const erreurs = (page as Page & { erreurs?: string[] }).erreurs ?? [];
  expect(erreurs, `Erreurs console sur ${nom} : ${erreurs.join(" | ")}`).toEqual([]);
}
