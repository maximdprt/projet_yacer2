import type { MetadataRoute } from "next";

// Manifeste de la web app installable (PWA) : le logo de Sezam (scripts/generer-icones.mjs).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "sezam",
    short_name: "sezam",
    description: "Le réseau social des étudiants tech : projets, recommandations et alternances.",
    start_url: "/accueil",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "fr",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
