// Configuration Playwright : parcours du RAT, messagerie à deux navigateurs, pages publiques
// et mobile 390 px. Lancé par smoke.yml contre l'URL déployée, ou en local (npm run test:e2e).
// Première fois en local : npx playwright install chromium
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  // Les scénarios partagent des comptes de test : un seul worker, dans l'ordre.
  workers: 1,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    // URL déployée (smoke.yml) ou serveur local.
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    locale: "fr-FR",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
