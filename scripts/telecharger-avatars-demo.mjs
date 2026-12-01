// Télécharge une photo de profil illustrée pour chaque membre de démo (jamais un vrai visage :
// les profils de démo sont fictifs). Résultat : public/demo/avatars/<pseudo>.svg
//
// Source : DiceBear, style « Notionists » (licence CC0, domaine public), appelé une seule fois ici.
// L'app ne contacte jamais DiceBear : les fichiers sont servis comme des fichiers statiques.
// Usage : node scripts/generer-seed.mjs && node scripts/telecharger-avatars-demo.mjs

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const DOSSIER = "public/demo/avatars";
mkdirSync(DOSSIER, { recursive: true });

// Les pseudos viennent du seed (prenom.nom, sans accents).
const seed = readFileSync("supabase/seed.sql", "utf8");
const pseudos = [...new Set([...seed.matchAll(/\/demo\/avatars\/([a-z0-9.]+)\.svg/g)].map((m) => m[1]))];

// Prénoms féminins de la démo : pas de barbe sur ces illustrations.
const FEMININS = ["lea", "chloe", "ines", "sarah", "amel", "nora", "jade", "zoe", "manon", "lina", "lena", "clara", "eva", "maelys", "julia", "nadia", "elise", "sofia", "claire", "camille"];

// Fonds doux, dans les tons de l'app (gris clairs et orange pâle).
const FONDS = "ffe4d6,f4f4f5,e4e4e7,ffedd5,fafafa";

for (const pseudo of pseudos) {
  const fichier = `${DOSSIER}/${pseudo}.svg`;
  if (existsSync(fichier)) continue;
  const prenom = pseudo.split(".")[0];
  const parametres = new URLSearchParams({
    seed: pseudo,
    backgroundColor: FONDS,
    beardProbability: FEMININS.includes(prenom) ? "0" : "35",
  });
  const reponse = await fetch(`https://api.dicebear.com/9.x/notionists/svg?${parametres}`);
  if (!reponse.ok) throw new Error(`Avatar ${pseudo} : erreur ${reponse.status}`);
  writeFileSync(fichier, await reponse.text());
  console.log(`avatar ${pseudo}`);
}
console.log(`${pseudos.length} avatars prêts`);

// Photos de profil par défaut des nouveaux membres sans photo (components/avatar.tsx en choisit
// une selon l'identifiant du membre) : 8 illustrations neutres, sans barbe.
mkdirSync("public/avatars-defaut", { recursive: true });
for (let n = 1; n <= 8; n++) {
  const fichier = `public/avatars-defaut/${n}.svg`;
  if (existsSync(fichier)) continue;
  const parametres = new URLSearchParams({ seed: `sezam-defaut-${n}`, backgroundColor: FONDS, beardProbability: "0" });
  const reponse = await fetch(`https://api.dicebear.com/9.x/notionists/svg?${parametres}`);
  if (!reponse.ok) throw new Error(`Avatar par défaut ${n} : erreur ${reponse.status}`);
  writeFileSync(fichier, await reponse.text());
}
console.log("8 avatars par défaut prêts");
