// Parcours du RAT de bout en bout (étape 5 du plan) :
// le junior publie → un pro commente → le pro recommande → le junior accepte →
// la porte est ouverte (recommandation affichée) et ils peuvent discuter.
// Les libellés suivent docs/interface.md (mêmes mots que LinkedIn).
import { expect, test } from "@playwright/test";
import { admin, connecter, creerCompte, supprimerComptes, SUFFIXE, type CompteTest } from "./outils";

test.describe.configure({ mode: "serial" });

let junior: CompteTest | undefined;
let pro: CompteTest | undefined;
let projetId = "";
const TITRE = `Mon API de réservation ${SUFFIXE}`;

test.beforeAll(async () => {
  junior = await creerCompte("junior", { visible_recruteurs: true, domaines: ["back-end"] });
  const { data: entreprise } = await admin()
    .from("entreprises")
    .insert({ nom: `Entreprise e2e ${SUFFIXE}`, demo: true })
    .select("id")
    .single();
  pro = await creerCompte("pro", {
    statut: "en_poste",
    github_pseudo: null,
    pro_verifie: true,
    recrute: true,
    poste: "Lead back-end",
    entreprise_id: entreprise?.id ?? null,
    domaines: ["back-end"],
  });
});

test.afterAll(async () => {
  await supprimerComptes([junior, pro]);
  await admin().from("entreprises").delete().eq("nom", `Entreprise e2e ${SUFFIXE}`);
});

test("1. le junior publie un projet depuis « Commencer un post »", async ({ page }) => {
  await connecter(page, junior!, "/fil");
  await page.getByRole("button", { name: /commencer un post/i }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel(/titre/i).fill(TITRE);
  await fenetre.getByLabel(/texte|de quoi/i).first().fill("Une API Node.js de réservation de salles, avec tests.");
  await fenetre.getByLabel(/lien github/i).fill("https://github.com/octocat/Hello-World");
  await fenetre.getByRole("button", { name: /publier/i }).click();
  await expect(page.getByText(TITRE).first()).toBeVisible();

  const { data } = await admin().from("projets").select("id").eq("titre", TITRE).single();
  projetId = data!.id as string;
  expect(projetId).toBeTruthy();
});

test("2. le post est visible déconnecté", async ({ browser }) => {
  const contexte = await browser.newContext();
  const page = await contexte.newPage();
  const reponse = await page.goto(`/projet/${projetId}`);
  expect(reponse?.status()).toBeLessThan(400);
  await expect(page.getByText(TITRE).first()).toBeVisible();
  await expect(page.getByText("octocat/Hello-World").first()).toBeVisible();
  await contexte.close();
});

test("3. le pro ne peut pas recommander avant d'avoir commenté", async () => {
  // Règle vérifiée par la base (RLS + peut_ouvrir_porte) : on appelle la fonction directement.
  const { data } = await admin().rpc("peut_ouvrir_porte", { p_pro: pro!.id, p_projet: projetId });
  expect(data).toBe(false);
});

test("4. le pro commente puis recommande", async ({ page }) => {
  await connecter(page, pro!, `/projet/${projetId}`);
  await page.getByRole("textbox", { name: /commentaire/i }).first().fill("Bon découpage. Ajoute des tests d'intégration.");
  await page.getByRole("button", { name: /^(publier|commenter|envoyer)$/i }).first().click();
  await expect(page.getByText("Bon découpage.").first()).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /^recommander$/i }).first().click();
  await page.getByLabel(/recommandation|texte|message/i).first().fill("Julie comprend son code et tient compte des retours.");
  await page.getByLabel(/transmettre/i).check();
  await page.getByRole("button", { name: /envoyer la recommandation|recommander/i }).last().click();
  await expect(page.getByText(/rien n.est envoyé sans|envoyée|demande envoyée/i).first()).toBeVisible();

  // Aucune fiche avant l'accord du junior.
  const { count } = await admin()
    .from("taches")
    .select("id", { count: "exact", head: true })
    .eq("donnees->>modele", "fiche_recap")
    .eq("donnees->>profil_id", pro!.id);
  expect(count ?? 0).toBe(0);
});

test("5. le junior accepte : la porte est ouverte", async ({ page }) => {
  await connecter(page, junior!, "/demandes");
  await expect(page.getByText(/j.accepte que/i).first()).toBeVisible();
  await page.getByRole("button", { name: /afficher sur mon profil/i }).first().click();
  await page.getByRole("button", { name: /transmettre/i }).first().click();

  const { data: porte } = await admin()
    .from("portes")
    .select("statut, affichee")
    .eq("pro_id", pro!.id)
    .eq("junior_id", junior!.id)
    .single();
  expect(porte?.statut).toBe("acceptee");
  expect(porte?.affichee).toBe(true);

  // La fiche récapitulative est maintenant en file d'envoi.
  const { count } = await admin()
    .from("taches")
    .select("id", { count: "exact", head: true })
    .eq("donnees->>modele", "fiche_recap")
    .eq("donnees->>profil_id", pro!.id);
  expect(count ?? 0).toBeGreaterThan(0);

  // La recommandation apparaît sur le profil public.
  await page.goto(`/in/${junior!.pseudo}`);
  await expect(page.getByText("Julie comprend son code").first()).toBeVisible();
});

test("6. ils peuvent discuter dans la messagerie", async ({ page }) => {
  await connecter(page, junior!, "/messagerie");
  await expect(page.getByText(new RegExp(pro!.prenom)).first()).toBeVisible();
});
