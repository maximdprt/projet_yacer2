import { expect, test } from "@playwright/test";
import { capturer, pageConnectee, pageVisiteur, TAILLES } from "./outils";

// Captures de tous les écrans de Sezam, en téléphone (390 × 844, tactile) et en ordinateur (1440 × 900).
// Chaque capture échoue s'il y a une erreur dans la console du navigateur.
const DOSSIER = "final";

for (const largeur of TAILLES) {
  test(`entrée directe sans connexion (${largeur})`, async ({ browser }) => {
    const page = await pageVisiteur(browser, largeur);
    await page.goto("/");
    await page.waitForURL("**/accueil**");
    await expect(page.getByRole("article").first()).toBeVisible();
    await capturer(page, DOSSIER, "01-accueil");
    await page.mouse.wheel(0, 900);
    await capturer(page, DOSSIER, "02-accueil-defilement");
  });

  test(`réseau de l'étudiante (${largeur})`, async ({ browser }) => {
    test.setTimeout(300_000); // 17 écrans à la suite
    const page = await pageConnectee(browser, "etudiant", largeur);
    const ecrans: [string, string][] = [
      ["/explorer", "03-explorer"],
      ["/explorer?secteur=jeux-video", "04-explorer-secteur"],
      ["/opportunites", "05-opportunites-pour-moi"],
      ["/opportunites?onglet=toutes", "06-opportunites-toutes"],
      ["/opportunites?onglet=candidatures", "07-candidatures"],
      ["/messages", "08-messages"],
      ["/notifications", "10-notifications"],
      ["/in/lea.martin", "11-profil-lea"],
      ["/in/lea.martin?onglet=experiences", "12-profil-experiences"],
      ["/in/lea.martin?onglet=recos", "13-profil-recos"],
      ["/in/yanis.haddad", "14-profil-etoile"],
      ["/creer", "15-creer"],
      ["/reglages", "16-reglages"],
      ["/e/ubisoft", "17-page-entreprise"],
      ["/ecoles/eugenia-school", "18-page-ecole"],
      ["/comment-ca-marche", "19-comment-ca-marche"],
    ];
    for (const [adresse, nom] of ecrans) {
      await page.goto(adresse);
      await capturer(page, DOSSIER, nom);
    }
    // Une conversation ouverte
    await page.goto("/messages");
    await page.getByRole("link", { name: /Karim Brahimi/ }).first().click();
    await page.waitForURL(/\/messages\/.+/);
    await capturer(page, DOSSIER, "09-conversation");
  });

  test(`espace entreprise (${largeur})`, async ({ browser }) => {
    const page = await pageConnectee(browser, "recruteur", largeur);
    await capturer(page, DOSSIER, "20-entreprise-offres");
    for (const [adresse, nom] of [
      ["/entreprise/candidatures", "21-entreprise-candidatures"],
      ["/entreprise/talents", "22-entreprise-talents"],
      ["/entreprise/page-publique", "23-entreprise-page"],
      ["/entreprise/recruteurs", "24-entreprise-recruteurs"],
    ]) {
      await page.goto(adresse);
      await capturer(page, DOSSIER, nom);
    }
  });

  test(`espace école (${largeur})`, async ({ browser }) => {
    const page = await pageConnectee(browser, "ecole", largeur);
    await capturer(page, DOSSIER, "25-ecole-tableau");
    for (const [adresse, nom] of [
      ["/ecole/eleves", "26-ecole-eleves"],
      ["/ecole/a-valider", "27-ecole-a-valider"],
      ["/ecole/inviter", "28-ecole-inviter"],
      ["/ecole/page", "29-ecole-page"],
    ]) {
      await page.goto(adresse);
      await capturer(page, DOSSIER, nom);
    }
  });
}
