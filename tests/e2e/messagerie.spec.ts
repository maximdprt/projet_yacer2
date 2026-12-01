// Messagerie (étape 6 du plan), avec DEUX navigateurs (deux contextes) :
// discussion en direct, présence, « écrit… », non lus, aperçu « Vous : 👍 »,
// junior qui ne peut pas écrire en premier à un pro inconnu, blocage.
import { expect, test, type Page } from "@playwright/test";
import { admin, connecter, creerCompte, supprimerComptes, type CompteTest } from "./outils";

test.describe.configure({ mode: "serial" });

let junior: CompteTest | undefined;
let recruteur: CompteTest | undefined;
let inconnu: CompteTest | undefined;

test.beforeAll(async () => {
  junior = await creerCompte("sacha", { visible_recruteurs: true });
  recruteur = await creerCompte("louise", { statut: "en_poste", github_pseudo: null, pro_verifie: true, recrute: true });
  inconnu = await creerCompte("inconnu", { statut: "en_poste", github_pseudo: null, pro_verifie: true });
});

test.afterAll(async () => {
  await supprimerComptes([junior, recruteur, inconnu]);
});

/** Zone de saisie de la conversation ouverte. */
function saisie(page: Page) {
  return page.getByRole("textbox", { name: /écrire un message|message/i }).last();
}

test("deux navigateurs discutent en direct, avec présence, « écrit… » et non lus", async ({ browser }) => {
  // La conversation est ouverte par le recruteur (membre en poste → junior visible).
  const ctxRecruteur = await browser.newContext();
  const ctxJunior = await browser.newContext();
  const pageR = await ctxRecruteur.newPage();
  const pageJ = await ctxJunior.newPage();

  await connecter(pageJ, junior!, "/messagerie");
  await connecter(pageR, recruteur!, `/in/${junior!.pseudo}`);

  await pageR.getByRole("button", { name: /^message$/i }).first().click();
  await saisie(pageR).fill("Bonjour Sacha, ton projet m'a plu.");
  await saisie(pageR).press("Enter");

  // Réception en temps réel, avec pastille de non-lu côté junior.
  await expect(pageJ.getByText("Bonjour Sacha, ton projet m'a plu.").first()).toBeVisible({ timeout: 15_000 });
  await expect(pageJ.getByLabel(/messagerie, \d+ non lu/i).first()).toBeVisible();

  // Présence : le junior voit le recruteur en ligne.
  await pageJ.getByText(recruteur!.prenom).first().click();
  await expect(pageJ.getByRole("img", { name: "En ligne" }).first()).toBeVisible({ timeout: 15_000 });

  // « écrit… » pendant que le recruteur tape (Broadcast).
  await saisie(pageR).pressSequentially("Tu es dispo", { delay: 80 });
  await expect(pageJ.getByText(new RegExp(`${recruteur!.prenom} écrit`, "i")).first()).toBeVisible({ timeout: 10_000 });
  await saisie(pageR).fill("");

  // J'aime rapide → aperçu « Vous : 👍 » dans la liste du junior.
  await pageJ.getByRole("button", { name: /j.aime|👍/i }).last().click();
  await pageJ.goto("/messagerie");
  await expect(pageJ.getByText("Vous : 👍").first()).toBeVisible();

  await ctxRecruteur.close();
  await ctxJunior.close();
});

test("un junior ne peut pas écrire en premier à un pro inconnu", async ({ page }) => {
  const { data } = await admin().rpc("peut_ecrire", { a: junior!.id, b: inconnu!.id });
  expect(data).toBe(false);

  await connecter(page, junior!, `/in/${inconnu!.pseudo}`);
  const bouton = page.getByRole("button", { name: /^message$/i }).first();
  await expect(bouton).toBeDisabled();
});

test("un membre bloqué ne peut plus écrire", async ({ browser }) => {
  const ctxJ = await browser.newContext();
  const ctxR = await browser.newContext();
  const pageJ = await ctxJ.newPage();
  const pageR = await ctxR.newPage();

  // Le junior bloque le recruteur depuis la conversation.
  await connecter(pageJ, junior!, "/messagerie");
  await pageJ.getByText(recruteur!.prenom).first().click();
  await pageJ.getByRole("button", { name: /plus d.actions|…/i }).last().click();
  await pageJ.getByRole("menuitem", { name: /bloquer/i }).click();

  // Côté base : le recruteur ne peut plus insérer de message.
  const { data: conv } = await admin()
    .from("participants")
    .select("conversation_id, bloque")
    .eq("profil_id", junior!.id)
    .eq("bloque", true)
    .limit(1)
    .single();
  expect(conv?.bloque).toBe(true);

  // Côté interface : la zone de saisie du recruteur est désactivée ou l'envoi échoue.
  await connecter(pageR, recruteur!, "/messagerie");
  await pageR.getByText(junior!.prenom).first().click();
  const zone = saisie(pageR);
  if (await zone.isEnabled()) {
    await zone.fill("Encore moi");
    await zone.press("Enter");
    await expect(pageR.getByText(/réessayer|bloqu/i).first()).toBeVisible({ timeout: 10_000 });
  } else {
    await expect(zone).toBeDisabled();
  }

  await ctxJ.close();
  await ctxR.close();
});
