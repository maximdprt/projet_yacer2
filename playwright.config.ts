// Configuration Playwright (smoke test et, plus tard, parcours du RAT complet).
// Dépendance à installer : npm i -D @playwright/test && npx playwright install chromium
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    // URL déployée (smoke.yml) ou serveur local.
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    locale: "fr-FR",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
