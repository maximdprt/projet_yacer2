// Télécharge de vraies vidéos tech pour les posts de démo, puis les prépare avec ffmpeg :
// 10 secondes maximum, format vertical 540 × 960 (comme les vidéos d'un téléphone), sans le son,
// et une image de couverture WebP. Résultat : public/demo/videos/vXX.mp4 et vXX.webp.
//
// Source : Mixkit (https://mixkit.co), licence « Mixkit Stock Video Free License » :
// utilisation gratuite dans un projet, sans attribution obligatoire (voir DECISIONS.md).
// Usage : node scripts/telecharger-videos-demo.mjs   (ffmpeg doit être installé)

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// [nom du fichier, identifiant Mixkit, sujet]
const VIDEOS = [
  ["v13", 47321, "hacker qui se connecte à un site"],
  ["v14", 31562, "tunnel de formes fractales"],
  ["v15", 21053, "données colorées qui défilent"],
  ["v16", 47266, "machine qui place des composants sur un circuit"],
  ["v17", 21364, "défilement d'une appli sur téléphone"],
  ["v18", 47050, "fibres optiques dans une salle serveur"],
  ["v19", 5399, "paysage 3D néon"],
  ["v20", 1728, "écran de code en gros plan"],
  ["v21", 99786, "animation d'appareils futuristes"],
  ["v22", 44644, "drone en vol"],
  ["v23", 22760, "code vert qui défile"],
  ["v24", 34838, "code numérique à l'écran"],
  ["v25", 23215, "lumières de baies de serveurs"],
  ["v26", 46635, "programmation et nouvelles technologies"],
  ["v28", 51609, "clavier gaming rétroéclairé"],
];

const DOSSIER = "public/demo/videos";
const TEMP = path.join(tmpdir(), "sezam-videos");
mkdirSync(DOSSIER, { recursive: true });
mkdirSync(TEMP, { recursive: true });

async function telecharger(id) {
  // On prend la meilleure qualité disponible parmi 720p, 1080p et 360p.
  for (const qualite of [720, 1080, 360]) {
    const url = `https://assets.mixkit.co/videos/${id}/${id}-${qualite}.mp4`;
    const reponse = await fetch(url);
    if (reponse.ok) {
      const fichier = path.join(TEMP, `${id}.mp4`);
      writeFileSync(fichier, Buffer.from(await reponse.arrayBuffer()));
      return fichier;
    }
  }
  throw new Error(`Vidéo Mixkit ${id} introuvable`);
}

for (const [nom, id, sujet] of VIDEOS) {
  const sortie = path.join(DOSSIER, `${nom}.mp4`);
  if (existsSync(sortie)) {
    console.log(`${nom} déjà présent (${sujet})`);
    continue;
  }
  const source = await telecharger(id);
  // Recadrage au centre en 9:16, 10 s, 30 images/s, H.264 léger, lecture progressive (faststart).
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", source, "-t", "10", "-an",
    "-vf", "scale=-2:960,crop=540:960,fps=30",
    "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    sortie,
  ]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1", "-i", sortie, "-frames:v", "1", "-c:v", "libwebp", "-quality", "75", path.join(DOSSIER, `${nom}.webp`)]);
  console.log(`${nom} prêt (${sujet})`);
}
rmSync(TEMP, { recursive: true, force: true });
