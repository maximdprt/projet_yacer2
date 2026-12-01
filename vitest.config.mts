import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import { fileURLToPath } from "node:url";

// Tests unitaires (règles et classement). Les variables d'environnement de dev sont chargées
// pour le test qui compare le classement SQL et TypeScript sur la vraie base.
export default defineConfig(({ mode }) => ({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/unitaires/**/*.test.ts"],
    env: loadEnv(mode === "test" ? "development" : mode, process.cwd(), ""),
  },
}));
