// Génère les médias de démo de Sezam, sans rien télécharger (cadrage, section 10) :
//  - 12 vidéos MP4 verticales (540 × 960, 8 à 15 s) avec ffmpeg, et leur couverture WebP ;
//  - 30 images WebP (interfaces, schémas, plans d'ensemble) avec sharp ;
//  - 2 GIF animés (motion design).
// Usage : node scripts/generer-medias-demo.mjs   (ffmpeg doit être installé)
// Seules v02, v03 et v07, les images (sauf i20 et i25) et les GIF sont utilisées : les autres vidéos ont été
// remplacées par de vraies vidéos (scripts/telecharger-videos-demo.mjs). Relancer ce script recrée les fichiers inutilisés.
// Les fichiers vont dans public/demo/ : ils sont servis tels quels par Next.js.

import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import sharp from "sharp";

const L = 540; // largeur des vidéos
const H = 960; // hauteur des vidéos
const IPS = 24; // images par seconde
const DOSSIER = "public/demo";
const VERT = "#7FD1AC"; // le vert du logo (--accent)
const NOIR = "#0A0A0A";

for (const d of ["videos", "images", "gifs"]) mkdirSync(`${DOSSIER}/${d}`, { recursive: true });

// Petit générateur pseudo-aléatoire déterministe (mêmes médias à chaque lancement).
function aleatoire(graine) {
  let s = graine >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const encodage = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "30", "-preset", "medium", "-movflags", "+faststart", "-an"];

/** Vidéo à partir d'une source « lavfi » de ffmpeg (fractale, jeu de la vie…). */
function videoLavfi(nom, source, duree) {
  const sortie = `${DOSSIER}/videos/${nom}.mp4`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", source, "-t", String(duree), "-r", String(IPS), ...encodage, sortie]);
  return sortie;
}

/** Vidéo image par image : dessin(t, i) renvoie un SVG, converti en PNG puis envoyé à ffmpeg. */
async function videoSvg(nom, duree, dessin) {
  const sortie = `${DOSSIER}/videos/${nom}.mp4`;
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(IPS), "-i", "-", ...encodage, sortie]);
  const fin = new Promise((ok, ko) => ff.on("close", (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg ${nom} : ${c}`)))));
  const total = Math.round(duree * IPS);
  for (let i = 0; i < total; i += 8) {
    // 8 images rendues en parallèle, écrites dans l'ordre
    const lot = await Promise.all(
      Array.from({ length: Math.min(8, total - i) }, (_, k) => sharp(Buffer.from(dessin((i + k) / IPS, i + k))).png({ compressionLevel: 1 }).toBuffer()),
    );
    for (const png of lot) if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await fin;
  return sortie;
}

function couverture(nom) {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.5", "-i", `${DOSSIER}/videos/${nom}.mp4`, "-frames:v", "1", "-c:v", "libwebp", "-quality", "75", `${DOSSIER}/videos/${nom}.webp`]);
}

const svg = (contenu, fond = NOIR, l = L, h = H) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}"><rect width="100%" height="100%" fill="${fond}"/>${contenu}</svg>`;
const echapper = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "Consolas, 'Courier New', monospace";
const SANS = "'Segoe UI', Arial, sans-serif";

// ---------------------------------------------------------------------------
// Vidéos dessinées image par image
// ---------------------------------------------------------------------------

// v05 : défilement de code façon éditeur sombre
const CODE = `use std::collections::HashMap;

/// Moteur de règles du jeu de la vie
pub struct Grille {
    largeur: usize,
    hauteur: usize,
    cellules: Vec<bool>,
}

impl Grille {
    pub fn nouvelle(l: usize, h: usize) -> Self {
        Grille { largeur: l, hauteur: h, cellules: vec![false; l * h] }
    }

    fn voisins(&self, x: usize, y: usize) -> u8 {
        let mut n = 0;
        for dy in [-1i32, 0, 1] {
            for dx in [-1i32, 0, 1] {
                if dx == 0 && dy == 0 { continue; }
                let nx = (x as i32 + dx).rem_euclid(self.largeur as i32);
                let ny = (y as i32 + dy).rem_euclid(self.hauteur as i32);
                if self.cellules[ny as usize * self.largeur + nx as usize] {
                    n += 1;
                }
            }
        }
        n
    }

    pub fn etape(&mut self) {
        let mut suivante = self.cellules.clone();
        for y in 0..self.hauteur {
            for x in 0..self.largeur {
                let vivante = self.cellules[y * self.largeur + x];
                let n = self.voisins(x, y);
                suivante[y * self.largeur + x] = matches!((vivante, n), (true, 2) | (_, 3));
            }
        }
        self.cellules = suivante;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn un_clignotant_oscille() {
        let mut g = Grille::nouvelle(5, 5);
        for x in 1..4 { g.cellules[2 * 5 + x] = true; }
        g.etape();
        assert!(g.cellules[1 * 5 + 2]);
        assert!(g.cellules[3 * 5 + 2]);
    }
}`.split("\n");
const MOTS_CLES = /\b(use|pub|struct|impl|fn|let|mut|for|in|if|continue|as|matches|mod|self|Self|true|false|vec|assert)\b/g;
function ligneCode(l) {
  let html = echapper(l);
  if (l.trim().startsWith("///") || l.trim().startsWith("#[")) return `<tspan fill="#8B949E">${html}</tspan>`;
  // Les nombres d'abord : sinon on colorerait les chiffres des couleurs « #FF7B72 » ajoutées.
  html = html.replace(/\b(\d+)\b/g, `<tspan fill="#79C0FF">$1</tspan>`).replace(MOTS_CLES, `<tspan fill="#FF7B72">$1</tspan>`);
  return html;
}
async function videoCode() {
  const hLigne = 26;
  return videoSvg("v05", 12, (t) => {
    const y0 = 120 - t * 70;
    const lignes = CODE.map((l, i) => {
      const y = y0 + i * hLigne;
      if (y < 60 || y > H + 20) return "";
      return `<text x="64" y="${y}" font-family="${MONO}" font-size="15" fill="#E6EDF3" xml:space="preserve">${ligneCode(l)}</text><text x="20" y="${y}" font-family="${MONO}" font-size="13" fill="#484F58">${i + 1}</text>`;
    }).join("");
    return svg(
      `${lignes}<rect width="${L}" height="56" fill="#161B22"/><circle cx="24" cy="28" r="6" fill="#FF5F56"/><circle cx="44" cy="28" r="6" fill="#FFBD2E"/><circle cx="64" cy="28" r="6" fill="#27C93F"/><text x="90" y="33" font-family="${MONO}" font-size="14" fill="#8B949E">src/grille.rs</text>`,
      "#0D1117",
    );
  });
}

// v06 : cube 3D en rotation (projection perspective, faces triées de l'arrière vers l'avant)
async function videoCube() {
  const sommets = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
  const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  const teintes = ["#7FD1AC", "#E4E4E7", "#71717A", "#FAFAFA", "#A1A1AA", "#52525B"];
  return videoSvg("v06", 10, (t) => {
    const a = t * 0.9, b = t * 0.6;
    const pts = sommets.map(([x, y, z]) => {
      let x1 = x * Math.cos(a) - z * Math.sin(a), z1 = x * Math.sin(a) + z * Math.cos(a);
      let y1 = y * Math.cos(b) - z1 * Math.sin(b), z2 = y * Math.sin(b) + z1 * Math.cos(b);
      const f = 520 / (z2 + 4.2);
      return [L / 2 + x1 * f, H / 2 + y1 * f, z2];
    });
    const dessin = faces
      .map((f, i) => ({ f, i, z: f.reduce((s, k) => s + pts[k][2], 0) / 4 }))
      .sort((p, q) => q.z - p.z)
      .map(({ f, i }) => `<polygon points="${f.map((k) => pts[k].slice(0, 2).join(",")).join(" ")}" fill="${teintes[i]}" stroke="${NOIR}" stroke-width="3" stroke-linejoin="round"/>`)
      .join("");
    const sol = Array.from({ length: 12 }, (_, k) => `<line x1="0" y1="${760 + k * k * 2.2}" x2="${L}" y2="${760 + k * k * 2.2}" stroke="#27272A"/>`).join("");
    return svg(`${sol}${dessin}<text x="24" y="44" font-family="${MONO}" font-size="16" fill="#71717A">rendu.cpp · ${Math.round(60 - 3 * Math.sin(t * 3))} ips</text>`);
  });
}

// v07 : faux jeu de plateforme en pixel art
async function videoPlateforme() {
  const P = 12; // taille d'un pixel
  const r = aleatoire(7);
  const nuages = Array.from({ length: 6 }, () => [r() * 1400, 80 + r() * 260, 3 + Math.floor(r() * 4)]);
  const pieces = Array.from({ length: 14 }, (_, k) => [300 + k * 170, 560 - (k % 3) * 70]);
  return videoSvg("v07", 14, (t) => {
    const cam = t * 140;
    let s = "";
    for (const [x, y, n] of nuages) {
      const xx = ((x - cam * 0.3) % 1400 + 1400) % 1400 - 200;
      s += `<rect x="${xx}" y="${y}" width="${n * P * 2}" height="${P * 2}" fill="#FAFAFA"/><rect x="${xx + P}" y="${y - P}" width="${(n - 1) * P * 2}" height="${P}" fill="#FAFAFA"/>`;
    }
    for (let k = -1; k < L / (P * 4) + 2; k++) {
      const x = k * P * 4 - (cam % (P * 4));
      s += `<rect x="${x}" y="720" width="${P * 4}" height="${P * 4}" fill="${k % 2 ? "#52525B" : "#71717A"}"/><rect x="${x}" y="768" width="${P * 4}" height="200" fill="#27272A"/>`;
    }
    for (const [px, py] of pieces) {
      const x = px - cam;
      if (x > -40 && x < L + 40 && !(x > 120 && x < 220)) s += `<rect x="${x}" y="${py + Math.sin(t * 6 + px) * 6}" width="${P * 2}" height="${P * 2}" fill="${VERT}"/>`;
    }
    const saut = Math.max(0, Math.sin(t * 3.2)) * 150;
    const yJ = 720 - P * 6 - saut;
    const pas = Math.floor(t * 8) % 2;
    s += `<rect x="150" y="${yJ}" width="${P * 4}" height="${P * 4}" fill="${VERT}"/><rect x="${150 + P * 2.5}" y="${yJ + P}" width="${P}" height="${P}" fill="${NOIR}"/>`;
    s += `<rect x="${150 + (pas ? 0 : P * 2)}" y="${yJ + P * 4}" width="${P * 2}" height="${P * 2}" fill="#FAFAFA"/>`;
    s += `<text x="24" y="52" font-family="${MONO}" font-size="22" fill="#FAFAFA">SCORE ${String(Math.floor(t * 37) * 10).padStart(5, "0")}</text>`;
    return svg(s, "#3F3F46");
  });
}

// v08 : terminal qui affiche un audit réseau ligne par ligne (cybersécurité)
async function videoTerminal() {
  const lignes = [
    "$ ./audit.sh 192.168.56.0/24",
    "[*] Découverte des hôtes…",
    "[+] 192.168.56.10  up  (passerelle)",
    "[+] 192.168.56.21  up  (serveur web)",
    "[+] 192.168.56.34  up  (base de données)",
    "[*] Ports ouverts sur .21",
    "    22/tcp   ssh      OpenSSH 9.6",
    "    80/tcp   http     nginx 1.26",
    "    443/tcp  https    nginx 1.26",
    "[!] En-tête HSTS absent sur :443",
    "[!] TLS 1.0 encore accepté",
    "[*] Ports ouverts sur .34",
    "    5432/tcp postgres  (filtré)",
    "[+] Rapport : rapport-audit.md",
    "$ cat rapport-audit.md | head",
    "# Audit du lab — 3 points à corriger",
    "1. Activer HSTS (max-age=31536000)",
    "2. Désactiver TLS 1.0 et 1.1",
    "3. Rotation des clés SSH",
    "$ █",
  ];
  return videoSvg("v08", 11, (t) => {
    const n = Math.min(lignes.length, Math.floor(t * 2.1) + 1);
    const debut = Math.max(0, n - 26);
    const texte = lignes.slice(debut, n).map((l, i) => {
      const couleur = l.startsWith("[!]") ? VERT : l.startsWith("[+]") ? "#3FB950" : l.startsWith("$") ? "#FAFAFA" : "#A1A1AA";
      return `<text x="28" y="${110 + i * 32}" font-family="${MONO}" font-size="17" fill="${couleur}" xml:space="preserve">${echapper(l)}</text>`;
    }).join("");
    return svg(`<rect width="${L}" height="56" fill="#161B22"/><text x="28" y="35" font-family="${MONO}" font-size="15" fill="#8B949E">lea@lab:~/audit</text>${texte}`, "#0D1117");
  });
}

// v09 : graphe réseau avec des paquets qui circulent
async function videoReseau() {
  const r = aleatoire(21);
  const noeuds = Array.from({ length: 14 }, () => [60 + r() * (L - 120), 140 + r() * (H - 280)]);
  const liens = [];
  noeuds.forEach((a, i) => {
    const proches = noeuds.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).sort((p, q) => p[0] - q[0]).slice(1, 3);
    for (const [, j] of proches) if (i < j) liens.push([i, j]);
  });
  return videoSvg("v09", 10, (t) => {
    let s = liens.map(([i, j]) => `<line x1="${noeuds[i][0]}" y1="${noeuds[i][1]}" x2="${noeuds[j][0]}" y2="${noeuds[j][1]}" stroke="#3F3F46" stroke-width="2"/>`).join("");
    liens.forEach(([i, j], k) => {
      const p = (t * 0.6 + k * 0.17) % 1;
      const x = noeuds[i][0] + (noeuds[j][0] - noeuds[i][0]) * p, y = noeuds[i][1] + (noeuds[j][1] - noeuds[i][1]) * p;
      s += `<circle cx="${x}" cy="${y}" r="5" fill="${VERT}"/>`;
    });
    noeuds.forEach(([x, y], k) => {
      const pulse = 14 + Math.sin(t * 4 + k) * 3;
      s += `<circle cx="${x}" cy="${y}" r="${pulse}" fill="#FAFAFA"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-family="${MONO}" font-size="12" fill="${NOIR}">${k + 1}</text>`;
    });
    return svg(`${s}<text x="24" y="60" font-family="${MONO}" font-size="18" fill="#A1A1AA">ospf · ${liens.length} liens · ${(t * 12.4).toFixed(0)} paquets</text>`);
  });
}

// v10 : graphique de données animé
async function videoDonnees() {
  const r = aleatoire(3);
  const valeurs = Array.from({ length: 9 }, () => 0.25 + r() * 0.7);
  return videoSvg("v10", 9, (t) => {
    const p = Math.min(1, t / 3);
    const lisse = 1 - Math.pow(1 - p, 3);
    let s = "";
    valeurs.forEach((v, i) => {
      const h = v * 520 * lisse;
      s += `<rect x="${50 + i * 50}" y="${800 - h}" width="34" height="${h}" rx="6" fill="${i === 6 ? VERT : "#E4E4E7"}"/>`;
    });
    const pts = valeurs.map((v, i) => `${67 + i * 50},${800 - v * 520 * lisse - 40 - Math.sin(t * 2 + i) * 8}`).join(" ");
    s += `<polyline points="${pts}" fill="none" stroke="#FAFAFA" stroke-width="3"/>`;
    s += `<text x="40" y="150" font-family="${SANS}" font-size="30" font-weight="600" fill="#FAFAFA">Prédiction des retards</text><text x="40" y="190" font-family="${MONO}" font-size="16" fill="#A1A1AA">TER Auvergne-Rhône-Alpes · R² ${(0.71 + lisse * 0.12).toFixed(2)}</text>`;
    return svg(s);
  });
}

// v11 : maquette d'appli mobile qui défile
async function videoMobile() {
  const cartes = ["Course du jour", "Trajet partagé", "Budget du mois", "Nouvelle playlist", "Rappel : TP", "Séance de sport", "Liste de courses", "Covoiturage", "Réservation salle"];
  return videoSvg("v11", 10, (t) => {
    const dy = (t * 90) % (cartes.length * 150);
    let s = `<rect x="70" y="60" width="400" height="840" rx="48" fill="#FAFAFA"/><rect x="200" y="78" width="140" height="22" rx="11" fill="${NOIR}"/>`;
    s += `<defs><clipPath id="ecran"><rect x="86" y="120" width="368" height="760" rx="20"/></clipPath></defs><g clip-path="url(#ecran)">`;
    for (let k = 0; k < cartes.length * 2; k++) {
      const y = 140 + k * 150 - dy;
      if (y < 0 || y > H) continue;
      const c = cartes[k % cartes.length];
      s += `<rect x="100" y="${y}" width="340" height="130" rx="18" fill="#FFFFFF" stroke="#E4E4E7"/><circle cx="148" cy="${y + 50}" r="24" fill="${k % 3 === 0 ? VERT : "#E4E4E7"}"/><text x="186" y="${y + 46}" font-family="${SANS}" font-size="20" font-weight="600" fill="${NOIR}">${c}</text><text x="186" y="${y + 74}" font-family="${SANS}" font-size="15" fill="#71717A">Il y a ${k + 2} min</text><rect x="124" y="${y + 96}" width="${120 + (k % 4) * 40}" height="10" rx="5" fill="#F4F4F5"/>`;
    }
    s += `</g>`;
    return svg(s, "#18181B");
  });
}

// v12 : bras robotique à 2 segments qui dessine une figure (cinématique inverse)
async function videoRobot() {
  const L1 = 210, L2 = 170, base = [L / 2, 760];
  const trace = [];
  return videoSvg("v12", 12, (t) => {
    const ang = t * 0.9;
    const cible = [L / 2 + 150 * Math.sin(ang * 2), 430 + 120 * Math.sin(ang * 3)];
    const dx = cible[0] - base[0], dy = cible[1] - base[1];
    const d = Math.min(L1 + L2 - 1, Math.hypot(dx, dy));
    const a2 = Math.acos((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2));
    const a1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(a2), L1 + L2 * Math.cos(a2));
    const coude = [base[0] + L1 * Math.cos(a1), base[1] + L1 * Math.sin(a1)];
    const main = [coude[0] + L2 * Math.cos(a1 + a2), coude[1] + L2 * Math.sin(a1 + a2)];
    trace.push(main);
    const chemin = trace.slice(-400).map((p) => p.join(",")).join(" ");
    return svg(
      `<polyline points="${chemin}" fill="none" stroke="${VERT}" stroke-width="4" stroke-linecap="round"/>
       <line x1="${base[0]}" y1="${base[1]}" x2="${coude[0]}" y2="${coude[1]}" stroke="#E4E4E7" stroke-width="26" stroke-linecap="round"/>
       <line x1="${coude[0]}" y1="${coude[1]}" x2="${main[0]}" y2="${main[1]}" stroke="#A1A1AA" stroke-width="18" stroke-linecap="round"/>
       <circle cx="${base[0]}" cy="${base[1]}" r="26" fill="#52525B"/><circle cx="${coude[0]}" cy="${coude[1]}" r="14" fill="#FAFAFA"/>
       <rect x="${base[0] - 90}" y="${base[1] + 20}" width="180" height="40" rx="8" fill="#3F3F46"/>
       <text x="24" y="60" font-family="${MONO}" font-size="16" fill="#A1A1AA">θ1=${((a1 * 180) / Math.PI).toFixed(0)}° θ2=${((a2 * 180) / Math.PI).toFixed(0)}°</text>`,
    );
  });
}

// ---------------------------------------------------------------------------
// Images (1200 × 900)
// ---------------------------------------------------------------------------
const IL = 1200, IH = 900;
const titresInterfaces = [
  ["Tableau de bord", "Ventes du trimestre"], ["Suivi des colis", "12 en cours"], ["Planning", "Semaine 49"],
  ["Monitoring", "Latence p95"], ["Boutique", "Panier · 3 articles"], ["Messagerie", "8 non lus"],
  ["Budget étudiant", "Décembre"], ["Gestion de stock", "Entrepôt Lyon"], ["Réservations", "Salle B204"],
  ["Analytics", "Visites uniques"], ["Back-office", "Modération"], ["Quiz", "Question 4/10"],
];
function imageInterface(k) {
  const r = aleatoire(100 + k);
  const [titre, sous] = titresInterfaces[k];
  let s = `<rect x="0" y="0" width="230" height="${IH}" fill="${NOIR}"/><text x="32" y="62" font-family="${SANS}" font-size="26" font-weight="600" fill="#FAFAFA" letter-spacing="-0.6">${titre.split(" ")[0].toLowerCase()}</text>`;
  ["Accueil", "Projets", "Équipe", "Rapports", "Réglages"].forEach((m, i) => {
    s += `<rect x="20" y="${110 + i * 56}" width="190" height="42" rx="10" fill="${i === 1 ? "#27272A" : "transparent"}"/><text x="40" y="${137 + i * 56}" font-family="${SANS}" font-size="17" fill="${i === 1 ? "#FAFAFA" : "#A1A1AA"}">${m}</text>`;
  });
  s += `<text x="280" y="90" font-family="${SANS}" font-size="38" font-weight="600" fill="${NOIR}">${titre}</text><text x="280" y="130" font-family="${SANS}" font-size="20" fill="#71717A">${sous}</text>`;
  for (let c = 0; c < 3; c++) {
    s += `<rect x="${280 + c * 300}" y="170" width="280" height="140" rx="16" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="2"/><text x="${304 + c * 300}" y="215" font-family="${SANS}" font-size="17" fill="#71717A">Indicateur ${c + 1}</text><text x="${304 + c * 300}" y="270" font-family="${SANS}" font-size="40" font-weight="600" fill="${c === 0 ? VERT : NOIR}">${Math.floor(r() * 900 + 100)}</text>`;
  }
  s += `<rect x="280" y="340" width="580" height="500" rx="16" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="2"/>`;
  const pts = Array.from({ length: 12 }, (_, i) => `${310 + i * 48},${780 - (0.2 + r() * 0.7) * 360}`).join(" ");
  s += `<polyline points="${pts}" fill="none" stroke="${NOIR}" stroke-width="4"/>`;
  for (let i = 0; i < 12; i++) s += `<line x1="${310 + i * 48}" y1="790" x2="${310 + i * 48}" y2="800" stroke="#A1A1AA"/>`;
  s += `<rect x="880" y="340" width="280" height="500" rx="16" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) s += `<circle cx="920" cy="${400 + i * 70}" r="18" fill="${i === 2 ? VERT : "#E4E4E7"}"/><rect x="952" y="${390 + i * 70}" width="${110 + r() * 60}" height="12" rx="6" fill="#E4E4E7"/><rect x="952" y="${410 + i * 70}" width="${60 + r() * 50}" height="10" rx="5" fill="#F4F4F5"/>`;
  return svg(s, "#FAFAFA", IL, IH);
}
const schemas = [
  ["Navigateur", "API Next.js", "PostgreSQL"], ["App mobile", "Passerelle", "Microservices"], ["Capteurs", "MQTT", "Tableau de bord"],
  ["Client", "Load balancer", "Serveurs web"], ["Collecte", "Nettoyage", "Modèle"], ["Front", "GraphQL", "Cache Redis"],
  ["Joueur", "Serveur de jeu", "Classement"], ["Caméra", "Détection", "Alerte"], ["Git push", "CI", "Déploiement"], ["Pare-feu", "DMZ", "Réseau interne"],
];
function imageSchema(k) {
  const [a, b, c] = schemas[k];
  const boite = (x, y, t, accent) => `<rect x="${x}" y="${y}" width="280" height="120" rx="18" fill="${accent ? VERT : "#FFFFFF"}" stroke="${NOIR}" stroke-width="3"/><text x="${x + 140}" y="${y + 70}" text-anchor="middle" font-family="${SANS}" font-size="26" font-weight="600" fill="${NOIR}">${t}</text>`;
  const fleche = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${NOIR}" stroke-width="3" marker-end="url(#f)"/>`;
  let s = `<defs><marker id="f" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M0,0 L12,6 L0,12 z" fill="${NOIR}"/></marker></defs>`;
  s += `<text x="80" y="110" font-family="${SANS}" font-size="40" font-weight="600" fill="${NOIR}">Architecture</text><text x="80" y="155" font-family="${MONO}" font-size="20" fill="#71717A">schéma v${k + 1} · ${a.toLowerCase()} → ${c.toLowerCase()}</text>`;
  s += boite(80, 380, a) + boite(460, 380, b, true) + boite(840, 380, c);
  s += fleche(360, 440, 452, 440) + fleche(740, 440, 832, 440);
  s += `<rect x="460" y="640" width="280" height="100" rx="18" fill="#F4F4F5" stroke="#A1A1AA" stroke-width="2" stroke-dasharray="8 6"/><text x="600" y="698" text-anchor="middle" font-family="${MONO}" font-size="20" fill="#52525B">journaux</text>` + fleche(600, 500, 600, 632);
  return svg(s, "#FAFAFA", IL, IH);
}
function imagePlan(k) {
  const r = aleatoire(300 + k);
  let s = "";
  if (k % 2 === 0) {
    // ville isométrique en blocs
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const x = 600 + (i - j) * 52, y = 260 + (i + j) * 30, h = 20 + r() * 140;
      const c = r() < 0.12 ? VERT : ["#E4E4E7", "#D4D4D8", "#FAFAFA"][Math.floor(r() * 3)];
      s += `<polygon points="${x},${y - h} ${x + 52},${y + 30 - h} ${x},${y + 60 - h} ${x - 52},${y + 30 - h}" fill="${c}" stroke="${NOIR}" stroke-width="2"/>`;
      s += `<polygon points="${x - 52},${y + 30 - h} ${x},${y + 60 - h} ${x},${y + 60} ${x - 52},${y + 30}" fill="#71717A" stroke="${NOIR}" stroke-width="2"/>`;
      s += `<polygon points="${x + 52},${y + 30 - h} ${x},${y + 60 - h} ${x},${y + 60} ${x + 52},${y + 30}" fill="#52525B" stroke="${NOIR}" stroke-width="2"/>`;
    }
    return svg(s, "#18181B", IL, IH);
  }
  // carte d'un circuit / niveau vu de dessus
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(r() * 24) * 50, y = Math.floor(r() * 18) * 50;
    s += `<path d="M${x},${y} h${50 + r() * 200} v${r() * 150}" fill="none" stroke="${i % 7 === 0 ? VERT : "#52525B"}" stroke-width="6" stroke-linecap="round"/>`;
    s += `<circle cx="${x}" cy="${y}" r="9" fill="#FAFAFA"/>`;
  }
  s += `<rect x="460" y="330" width="280" height="240" rx="14" fill="${NOIR}" stroke="#A1A1AA" stroke-width="4"/><text x="600" y="462" text-anchor="middle" font-family="${MONO}" font-size="34" fill="#FAFAFA">MCU-${k}</text>`;
  return svg(s, "#27272A", IL, IH);
}

// ---------------------------------------------------------------------------
async function principal() {
  console.log("Vidéos ffmpeg (lavfi)…");
  videoLavfi("v01", `mandelbrot=size=${L}x${H}:rate=${IPS}:start_scale=3:end_scale=0.3:end_pts=240`, 10);
  videoLavfi("v02", `life=s=135x240:mold=10:r=${IPS}:ratio=0.1:death_color=#0A0A0A:life_color=#7FD1AC,scale=${L}:${H}:flags=neighbor`, 12);
  videoLavfi("v03", `gradients=s=${L}x${H}:c0=0A0A0A:c1=7FD1AC:c2=FAFAFA:c3=52525B:n=4:speed=0.015:type=spiral:r=${IPS}`, 9);
  videoLavfi("v04", `cellauto=s=135x240:rule=110:r=${IPS}:full=0,scale=${L}:${H}:flags=neighbor,negate`, 15);
  console.log("Vidéos dessinées…");
  await videoCode();
  await videoCube();
  await videoPlateforme();
  await videoTerminal();
  await videoReseau();
  await videoDonnees();
  await videoMobile();
  await videoRobot();
  for (let i = 1; i <= 12; i++) couverture(`v${String(i).padStart(2, "0")}`);

  console.log("GIF…");
  for (const [nom, source] of [["g01", "v03"], ["g02", "v09"]]) {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-t", "4", "-i", `${DOSSIER}/videos/${source}.mp4`, "-vf",
      "fps=12,scale=360:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=48[p];[b][p]paletteuse", `${DOSSIER}/gifs/${nom}.gif`]);
  }

  console.log("Images…");
  let n = 0;
  const ecrire = (contenu) => sharp(Buffer.from(contenu)).webp({ quality: 78 }).toFile(`${DOSSIER}/images/i${String(++n).padStart(2, "0")}.webp`);
  for (let k = 0; k < 12; k++) await ecrire(imageInterface(k));
  for (let k = 0; k < 10; k++) await ecrire(imageSchema(k));
  for (let k = 0; k < 8; k++) await ecrire(imagePlan(k));
  console.log(`Terminé : 12 vidéos, 2 GIF, ${n} images dans ${DOSSIER}/`);
}

if (!existsSync("package.json")) throw new Error("Lancer depuis la racine du projet.");
principal().catch((e) => {
  console.error(e);
  process.exit(1);
});
