import { defineConfig } from "@playwright/test";

// Captures et parcours, contre le serveur de dev (npm run dev) ou une URL déployée (BASE_URL).
// En local, on utilise le Chrome installé (channel "chrome") : aucun navigateur à télécharger.
export default defineConfig({
  testDir: "tests",
  timeout: 90_000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:3000",
    channel: process.env.CI ? undefined : "chrome",
    locale: "fr-FR",
  },
});
