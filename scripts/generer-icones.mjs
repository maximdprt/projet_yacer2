// Icônes de la PWA : la serrure de Sezam (cadenas blanc, trou de serrure orange) sur un carré noir.
// Même dessin que le composant Serrure (components/marque.tsx). Usage : node scripts/generer-icones.mjs
import sharp from "sharp";

const svg = (taille, rayon) => `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${rayon}" fill="#0A0A0A"/>
  <g transform="translate(26 20) scale(2)">
    <path d="M6.5 12V8.5a5.5 5.5 0 0 1 11 0V12" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="2" y="11" width="20" height="16" rx="4.5" fill="#FFFFFF"/>
    <circle cx="12" cy="17.5" r="2.6" fill="#FF5A1F"/>
    <path d="M10.9 18.5h2.2l.6 4.2h-3.4z" fill="#FF5A1F"/>
  </g>
</svg>`;

for (const [fichier, taille, rayon] of [
  ["public/icone-192.png", 192, 0], ["public/icone-512.png", 512, 0], ["app/icon.png", 64, 22], ["app/apple-icon.png", 180, 0],
]) {
  await sharp(Buffer.from(svg(taille, rayon))).png().toFile(fichier);
  console.log(fichier);
}
