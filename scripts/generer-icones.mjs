// Icônes de la PWA et logo de l'app, à partir du logo de Sezam (assets/sezam-logo-fixe.png, 1024 × 1024).
// Les coins transparents sont remplis en menthe (#B8F0D6) pour les icônes « plein carré » (iOS, Android).
// Usage : node scripts/generer-icones.mjs
import sharp from "sharp";

const SOURCE = "assets/sezam-logo-fixe.png";
const MENTHE = "#B8F0D6";

// [fichier, taille, coins remplis en menthe ?]
for (const [fichier, taille, plein] of [
  ["public/marque/sezam-logo.png", 256, false],
  ["app/icon.png", 64, false],
  ["app/apple-icon.png", 180, true],
  ["public/icone-192.png", 192, true],
  ["public/icone-512.png", 512, true],
]) {
  let image = sharp(SOURCE).resize(taille, taille);
  if (plein) image = image.flatten({ background: MENTHE });
  await image.png().toFile(fichier);
  console.log(fichier);
}
