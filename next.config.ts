import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pas de Cache Components : toutes les pages lisent la session (cookies) et restent dynamiques.
  turbopack: {
    // Racine explicite : un package-lock.json traîne dans le dossier utilisateur.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Pas d'indicateur de dev en bas de l'écran (il masquerait la barre de navigation sur les captures).
  devIndicators: false,
};

export default nextConfig;
