// Écrit supabase/seed.sql : les données de démo de Sezam (cadrage, section 10).
// Tout est marqué demo = true. Données déterministes (même résultat à chaque lancement).
// Usage : node scripts/generer-seed.mjs
//
// Les personnes sont fictives. Les entreprises et les écoles sont réelles mais leurs
// pages, offres et messages sont des DONNÉES DE DÉMONSTRATION (signalées dans l'app).
// Les liens GitHub des profils de démo pointent vers des organisations open source
// publiques (OWASP, godotengine…) : le profil l'indique (voir DECISIONS.md).

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const C = JSON.parse(readFileSync("scripts/communes-demo.json", "utf8"));

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------
let graine = 2026;
const hasard = () => ((graine = (graine * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const entier = (min, max) => min + Math.floor(hasard() * (max - min + 1));
const choisir = (liste) => liste[Math.floor(hasard() * liste.length)];
const id = (prefixe, n) => `${prefixe}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const tab = (liste) => (liste && liste.length ? `array[${liste.map(q).join(",")}]::text[]` : "'{}'::text[]");
const il_y_a = (heures) => `now() - interval '${Math.round(heures * 60)} minutes'`;
const sansAccent = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "");
const pseudoDe = (p, n) => sansAccent(`${p}.${n}`).toLowerCase().replace(/[^a-z0-9.]/g, "");

// ---------------------------------------------------------------------------
// Écoles et entreprises
// ---------------------------------------------------------------------------
const ECOLES = [
  { cle: "eugenia", slug: "eugenia-school", nom: "Eugenia School", ville: "Paris · Lyon", formations: ["Bachelor Développeur web", "Bachelor Cybersécurité", "MSc Data et IA", "Bachelor Game & Motion"], description: "École du numérique à Paris et à Lyon : développement, cybersécurité, data et création. (Page de démonstration.)" },
  { cle: "epitech", slug: "epitech-lyon", nom: "Epitech Lyon", ville: "Lyon", formations: ["Programme Grande École", "MSc Pro"], description: "Campus lyonnais d'Epitech, pédagogie par projets. (Page de démonstration.)" },
  { cle: "hetic", slug: "hetic", nom: "HETIC", ville: "Paris", formations: ["Bachelor Web", "MSc Tech"], description: "École du web et du design. (Page de démonstration.)" },
  { cle: "insa", slug: "insa-lyon", nom: "INSA Lyon", ville: "Villeurbanne", formations: ["Informatique", "Télécommunications"], description: "École d'ingénieurs sur le campus de la Doua. (Page de démonstration.)" },
];
ECOLES.forEach((e, i) => (e.id = id("4", i + 1)));
const ecole = (cle) => ECOLES.find((e) => e.cle === cle);

const ENTREPRISES = [
  { cle: "ubisoft", slug: "ubisoft", nom: "Ubisoft", secteurs: ["jeux-video", "3d-motion"], villes: ["Montpellier", "Lyon"], site: "https://www.ubisoft.com", description: "Studios de création de jeux vidéo. Page et offres de démonstration créées pour Sezam." },
  { cle: "thales", slug: "thales", nom: "Thales", secteurs: ["cybersecurite", "reseaux", "robotique"], villes: ["Paris", "Toulouse"], site: "https://www.thalesgroup.com", description: "Défense, aéronautique, spatial et cybersécurité. Page et offres de démonstration créées pour Sezam." },
  { cle: "sopra", slug: "sopra-steria", nom: "Sopra Steria", secteurs: ["web", "data-ia", "cybersecurite"], villes: ["Villeurbanne"], site: "https://www.soprasteria.com", description: "Conseil et services numériques. Page et offres de démonstration créées pour Sezam." },
  { cle: "doctolib", slug: "doctolib", nom: "Doctolib", secteurs: ["web", "mobile", "data-ia"], villes: ["Paris"], site: "https://www.doctolib.fr", description: "Logiciels pour la santé. Page et offres de démonstration créées pour Sezam." },
  { cle: "capgemini", slug: "capgemini", nom: "Capgemini", secteurs: ["web", "data-ia", "cybersecurite"], villes: ["Lyon"], site: "https://www.capgemini.com", description: "Conseil et transformation numérique. Page et offres de démonstration créées pour Sezam." },
];
ENTREPRISES.forEach((e, i) => (e.id = id("5", i + 1)));
const entreprise = (cle) => ENTREPRISES.find((e) => e.cle === cle);

// ---------------------------------------------------------------------------
// Membres
// ---------------------------------------------------------------------------
// [prénom, nom, école, formation, secteurs, commune, contrats, dispo, mobilité km, organisation GitHub,
//  compétences, accroche, recommandations visées]
const ETUDIANTS = [
  ["Léa", "Martin", "eugenia", "Bachelor Cybersécurité", ["cybersecurite", "web"], "Lyon", ["alternance"], "2027-01-04", 50, "OWASP", ["Python", "Linux", "Burp Suite", "Docker", "OWASP Top 10"], "Je casse des applis web pour apprendre à les protéger.", 312],
  ["Yanis", "Haddad", "epitech", "Programme Grande École", ["jeux-video", "3d-motion"], "Villeurbanne", ["alternance"], "2027-09-01", 30, "godotengine", ["C++", "Godot", "Rust", "Shaders"], "Je code des jeux en pixel art et des moteurs maison.", 1180],
  ["Chloé", "Bernard", "insa", "Informatique", ["data-ia"], "Villeurbanne", ["stage"], "2027-02-01", 100, "scikit-learn", ["Python", "Pandas", "scikit-learn", "SQL"], "Des données propres, des graphiques honnêtes.", 245],
  ["Malik", "Diallo", "eugenia", "Bachelor Développeur web", ["web", "mobile"], "Saint-Denis", ["alternance"], "2026-12-15", 30, "vercel", ["React", "Next.js", "TypeScript", "Tailwind"], "Front-end, accessibilité, et beaucoup de café.", 156],
  ["Inès", "Morel", "hetic", "Bachelor Web", ["3d-motion", "web"], "Montreuil", ["alternance"], "2027-09-01", 20, "blender", ["Blender", "After Effects", "Three.js"], "Motion design et 3D temps réel pour le web.", 98],
  ["Hugo", "Lefèvre", "epitech", "MSc Pro", ["reseaux", "cybersecurite"], "Caluire-et-Cuire", ["alternance"], "2027-01-04", 40, "FRRouting", ["Cisco", "Linux", "Ansible", "Wireshark"], "Les paquets ne se perdent jamais vraiment.", 87],
  ["Sarah", "Nguyen", "eugenia", "MSc Data et IA", ["data-ia"], "Paris", ["alternance"], "2027-09-01", 30, "pytorch", ["Python", "PyTorch", "SQL", "MLflow"], "Je rends les modèles explicables.", 402],
  ["Tom", "Garcia", "insa", "Informatique", ["robotique", "data-ia"], "Villeurbanne", ["stage"], "2027-03-01", 200, "ros2", ["C++", "ROS 2", "Python", "OpenCV"], "Des robots qui voient et qui comprennent.", 133],
  ["Amel", "Benali", "hetic", "MSc Tech", ["mobile"], "Vincennes", ["alternance"], "2027-09-01", 30, "flutter", ["Flutter", "Dart", "Kotlin", "Swift"], "Des applis mobiles rapides et accessibles.", 77],
  ["Lucas", "Petit", "eugenia", "Bachelor Cybersécurité", ["cybersecurite"], "Vénissieux", ["alternance"], "2027-01-04", 30, "rapid7", ["Python", "Metasploit", "Linux", "Bash"], "CTF le week-end, pentest la semaine.", 64],
  ["Nora", "Fontaine", "epitech", "MSc Pro", ["web"], "Lyon", ["cdi", "alternance"], "2027-07-01", 50, "sveltejs", ["Svelte", "Node.js", "PostgreSQL"], "Full stack, du schéma SQL au pixel.", 190],
  ["Adam", "Roux", "eugenia", "Bachelor Game & Motion", ["jeux-video"], "Bron", ["alternance", "stage"], "2027-09-01", 60, "godotengine", ["Unity", "C#", "Blender", "C++"], "Gameplay programmer en devenir.", 58],
  ["Jade", "Lambert", "insa", "Télécommunications", ["reseaux"], "Villeurbanne", ["stage"], "2027-02-01", 50, "wireshark", ["Wireshark", "Python", "IPv6"], "Réseaux, IPv6 et un peu de radio.", 41],
  ["Rayan", "Mercier", "epitech", "Programme Grande École", ["web", "data-ia"], "Écully", ["alternance"], "2027-09-01", 30, "vercel", ["Java", "Spring", "Kafka", "React"], "Back-end Java et flux d'événements.", 72],
  ["Zoé", "Girard", "hetic", "Bachelor Web", ["web"], "Montreuil", ["alternance"], "2027-09-01", 20, "sveltejs", ["Svelte", "TypeScript", "CSS"], "Interfaces sobres, CSS soigné.", 115],
  ["Ilyes", "Bouzid", "eugenia", "Bachelor Développeur web", ["web"], "Paris", ["alternance"], "2027-01-04", 30, "vercel", ["Laravel", "Vue", "MySQL"], "PHP moderne et Vue.js.", 36],
  ["Manon", "Roche", "eugenia", "MSc Data et IA", ["data-ia"], "Boulogne-Billancourt", ["alternance"], "2027-09-01", 40, "scikit-learn", ["Python", "dbt", "BigQuery"], "Analytics engineer : du brut au tableau de bord.", 128],
  ["Enzo", "Faure", "hetic", "MSc Tech", ["cybersecurite", "reseaux"], "Nanterre", ["alternance"], "2027-01-04", 30, "OWASP", ["Kubernetes", "Terraform", "AWS"], "Sécurité du cloud et infra as code.", 49],
  ["Lina", "Chevalier", "eugenia", "Bachelor Développeur web", ["mobile", "web"], "Issy-les-Moulineaux", ["alternance"], "2027-09-01", 30, "expo", ["React Native", "Expo", "TypeScript"], "Mobile d'abord, toujours.", 88],
  ["Noah", "Blanc", "eugenia", "Bachelor Game & Motion", ["3d-motion", "jeux-video"], "Créteil", ["stage"], "2027-04-01", 30, "blender", ["Three.js", "WebGL", "Blender", "GLSL"], "Shaders, lumière et particules.", 172],
  ["Léna", "Robin", "epitech", "MSc Pro", ["robotique"], "Grenoble", ["alternance"], "2027-09-01", 100, "ArduPilot", ["C", "Arduino", "ROS 2"], "Drones et systèmes embarqués.", 27],
  ["Mathis", "Colin", "insa", "Informatique", ["data-ia", "robotique"], "Saint-Étienne", ["stage"], "2027-02-01", 80, "pytorch", ["Python", "PyTorch", "CUDA"], "Vision par ordinateur et GPU.", 55],
  ["Clara", "Henry", "eugenia", "Bachelor Développeur web", ["web"], "Lyon", ["alternance"], "2027-09-01", 30, "vercel", ["React", "Node.js", "Supabase"], "J'aime les applis qui chargent vite.", 66],
  ["Bilal", "Amrani", "epitech", "Programme Grande École", ["cybersecurite"], "Lyon", ["alternance"], "2027-01-04", 30, "rapid7", ["Rust", "Reverse", "Ghidra"], "Reverse engineering et Rust.", 143],
  ["Eva", "Marchand", "hetic", "Bachelor Web", ["3d-motion"], "Paris", ["alternance"], "2027-09-01", 20, "blender", ["Cinema 4D", "After Effects", "Figma"], "Motion designer, boucles parfaites.", 19],
  ["Louis", "Perrin", null, null, ["robotique", "reseaux"], "Toulouse", ["alternance"], "2027-09-01", 50, "ros2", ["C++", "ROS 2", "LoRa"], "Capteurs connectés et robotique mobile.", 22],
  ["Maëlys", "Dupont", null, null, ["jeux-video"], "Montpellier", ["alternance"], "2027-09-01", 30, "godotengine", ["Godot", "GDScript", "Aseprite"], "Pixel art et level design.", 34],
  ["Sami", "Lopez", "eugenia", "Bachelor Cybersécurité", ["cybersecurite", "reseaux"], "Villeurbanne", ["alternance"], "2027-01-04", 30, "OWASP", ["Python", "pfSense", "Suricata"], "Blue team : détecter avant de réparer.", 25],
  ["Julia", "Moreau", null, null, ["mobile", "web"], "Nantes", ["stage"], "2027-03-01", 30, "flutter", ["Flutter", "Firebase", "Figma"], "Je design et je code mes applis.", 12],
  ["Théo", "Garnier", "eugenia", "Bachelor Développeur web", ["web", "mobile"], "Lyon", ["alternance"], "2027-01-04", 30, "expo", ["JavaScript", "React", "Expo"], "Première année, beaucoup d'envie.", 10],
];

const MEMBRES = [];
ETUDIANTS.forEach((e, i) => {
  const [prenom, nom, ecoleCle, formation, secteurs, commune, contrats, dispo, mobilite, github, competences, accroche, recos] = e;
  MEMBRES.push({
    cle: pseudoDe(prenom, nom), id: id("1", i + 1), email: i === 0 ? "etudiant@demo.fr" : `${pseudoDe(prenom, nom)}@sezam-demo.test`,
    prenom, nom, type: "membre", statut: "etudiant", ecole: ecoleCle, formation, secteurs, commune, contrats, dispo, mobilite, github,
    competences, accroche, recos,
    titre: `Étudiant${["Léa", "Chloé", "Inès", "Sarah", "Amel", "Nora", "Jade", "Zoé", "Manon", "Lina", "Léna", "Clara", "Eva", "Maëlys", "Julia"].includes(prenom) ? "e" : ""} ${({ cybersecurite: "en cybersécurité", "jeux-video": "en jeu vidéo", "data-ia": "en data et IA", web: "en développement web", "3d-motion": "en 3D et motion design", reseaux: "en réseaux", robotique: "en robotique", mobile: "en développement mobile" })[secteurs[0]]}`,
    rythme: contrats.includes("alternance") ? "3 semaines en entreprise, 1 semaine à l'école" : null,
    regions: prenom === "Adam" ? ["Occitanie"] : prenom === "Léa" ? ["Auvergne-Rhône-Alpes"] : [],
    teletravail: i % 3 === 0,
    anciennete: 90 - i,
  });
});

const RECRUTEURS = [
  ["Karim", "Brahimi", "ubisoft", "Lyon", "Talent acquisition", "recruteur@demo.fr"],
  ["Nadia", "Ferhat", "thales", "Paris", "Responsable recrutement alternance", null],
  ["Julien", "Morel", "sopra", "Villeurbanne", "Recruteur tech", null],
  ["Élise", "Laurent", "doctolib", "Paris", "Tech recruiter", null],
  ["Thomas", "Girard", "capgemini", "Lyon", "Chargé de recrutement", null],
];
RECRUTEURS.forEach(([prenom, nom, ent, commune, titre, email], i) => {
  const e = entreprise(ent);
  MEMBRES.push({
    cle: pseudoDe(prenom, nom), id: id("2", i + 1), email: email ?? `${pseudoDe(prenom, nom)}@sezam-demo.test`, prenom, nom,
    type: "entreprise_admin", statut: "pro", entreprise: ent, commune, secteurs: e.secteurs.slice(0, 2), contrats: [],
    titre: `${titre} · ${e.nom}`, accroche: `Je recrute des alternants et des stagiaires chez ${e.nom}.`, recos: 0, competences: ["Recrutement", "Tech"],
    anciennete: 120,
  });
});
const PROS = [
  ["Sofia", "Rossi", "Paris", "Lead développeuse web", ["web"], "vercel", 260],
  ["Mehdi", "Kaci", "Lyon", "Développeur mobile senior", ["mobile"], "flutter", 140],
  ["Claire", "Vidal", "Toulouse", "Ingénieure sécurité", ["cybersecurite"], "OWASP", 310],
];
PROS.forEach(([prenom, nom, commune, titre, secteurs, github, recos], i) => {
  MEMBRES.push({
    cle: pseudoDe(prenom, nom), id: id("2", 10 + i), email: `${pseudoDe(prenom, nom)}@sezam-demo.test`, prenom, nom,
    type: "membre", statut: "pro", commune, secteurs, contrats: [], github, titre, recos,
    accroche: "Je relis volontiers vos projets et je recommande ceux qui m'impressionnent.", competences: ["Revue de code", "Architecture", "Mentorat"],
    anciennete: 150,
  });
});
MEMBRES.push({
  cle: "camille.durand", id: id("3", 1), email: "ecole@demo.fr", prenom: "Camille", nom: "Durand", type: "ecole_admin", statut: "pro",
  commune: "Paris", secteurs: [], contrats: [], titre: "Relations entreprises · Eugenia School", accroche: null, recos: 0, competences: [], anciennete: 200,
});
const M = Object.fromEntries(MEMBRES.map((m) => [m.cle, m]));
const etudiants = MEMBRES.filter((m) => m.statut === "etudiant");

// Vérification : Léa, Clara et Théo… Clara et Théo attendent leur certification.
const NON_CERTIFIES = ["clara.henry", "theo.garnier"];

// CV de démo (petits PDF) pour les profils complets
mkdirSync("public/demo/cv", { recursive: true });
function pdfSimple(lignes) {
  const contenu = ["BT", "/F1 22 Tf", "60 770 Td", ...lignes.flatMap((l, i) => [i === 1 ? "/F1 13 Tf" : "", `(${sansAccent(l).replace(/[()\\]/g, "")}) Tj`, "0 -26 Td"]), "ET"].filter(Boolean).join("\n");
  const objets = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${contenu.length} >>\nstream\n${contenu}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const positions = [];
  objets.forEach((o, i) => {
    positions.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}`;
  pdf += `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}
etudiants.forEach((m, i) => {
  if (i % 4 === 3) return; // un profil sur quatre sans CV (profil incomplet)
  m.cv = `/demo/cv/${m.cle}.pdf`;
  writeFileSync(`public${m.cv}`, pdfSimple([`${m.prenom} ${m.nom}`, m.titre, m.accroche, `Competences : ${m.competences.join(", ")}`, `Recherche : ${m.contrats.join(", ")} - disponible le ${m.dispo}`, "CV de demonstration - Sezam"]));
});

// ---------------------------------------------------------------------------
// Posts (60 sur 3 semaines)
// ---------------------------------------------------------------------------
const P = []; // { auteur, secteur, texte, github, hashtags, medias }
const post = (auteur, secteur, texte, github, hashtags, medias = []) => P.push({ auteur, secteur, texte, github, hashtags, medias });

post("lea.martin", "cybersecurite", "J'ai monté un petit lab chez moi (3 VM, un pfSense, une appli volontairement vulnérable) et j'ai écrit un script qui fait l'audit de base : découverte des hôtes, ports ouverts, en-têtes HTTP manquants.\n\nRésultat : 3 points à corriger que je n'aurais jamais vus à la main. Le script et le rapport sont sur GitHub, je prends tous les retours !", "https://github.com/OWASP/wstg", ["cybersecurite", "pentest", "lab"], ["v13"]);
post("yanis.haddad", "jeux-video", "Le jeu de la vie de Conway, en Rust, avec un rendu pixel art. 60 images par seconde sur une grille de 135 × 240, et la règle tient en une ligne grâce à matches!.\n\nProchaine étape : le porter en WebAssembly pour le jouer dans le navigateur.", "https://github.com/godotengine/godot-demo-projects", ["rust", "pixelart", "gamedev"], ["v02"]);
post("noah.blanc", "3d-motion", "Un zoom infini dans l'ensemble de Mandelbrot, calculé dans un fragment shader. Le plus dur : garder de la précision quand on zoome très loin (j'ai fini par passer en double précision émulée).", "https://github.com/blender/blender", ["glsl", "shader", "fractale"], ["v14"]);
post("sarah.nguyen", "data-ia", "Projet de fin de semestre : prédire les retards des TER en Auvergne-Rhône-Alpes à partir des données ouvertes SNCF et de la météo. R² de 0,83 sur le jeu de test.\n\nCe qui m'a le plus appris : expliquer le modèle avec SHAP. La pluie compte beaucoup moins que l'heure de pointe !", "https://github.com/pytorch/pytorch", ["data", "machinelearning", "opendata"], ["v21"]);
post("malik.diallo", "web", "Mon tableau de bord en Next.js : Server Components pour les lectures, Server Actions pour les écritures, et zéro librairie de state management.\n\nScore Lighthouse : 100 en accessibilité. Trois écrans en carrousel ci-dessous 👇", "https://github.com/vercel/next.js", ["nextjs", "react", "accessibilite"], ["i01", "i02", "i13"]);
post("ines.morel", "3d-motion", "Une boucle de motion design de 9 secondes, entièrement procédurale (dégradé en spirale qui respire). Pensée pour l'écran d'accueil d'une appli.", null, ["motiondesign", "loop"], ["v03"]);
post("tom.garcia", "robotique", "Bras robotique à 2 segments simulé, piloté par cinématique inverse : on donne un point, le bras calcule ses angles et le suit. Ici il dessine une courbe de Lissajous.\n\nLa même logique tourne sur un vrai bras imprimé en 3D au fablab de l'INSA.", "https://github.com/ros2/ros2", ["robotique", "ros2", "cinematique"], ["v16"]);
post("lina.chevalier", "mobile", "Maquette animée de mon appli de colocation : listes partagées, budget, rappels. Faite en React Native avec Expo, testée sur Android et iOS.\n\nJe cherche des testeurs : écrivez-moi si vous vivez en colocation !", "https://github.com/expo/expo", ["reactnative", "expo", "mobile"], ["v17"]);
post("hugo.lefevre", "reseaux", "Simulation d'un réseau OSPF de 14 routeurs : chaque point orange est un paquet. J'ai coupé des liens au hasard pour voir combien de temps le réseau met à reconverger.\n\nRéponse : moins d'une seconde avec les bons timers.", "https://github.com/FRRouting/frr", ["reseaux", "ospf", "frr"], ["v18"]);
post("adam.roux", "jeux-video", "Mon petit moteur 3D en C++ : projection perspective, tri des faces de l'arrière vers l'avant, et un sol en lignes de fuite. Pas d'OpenGL, juste des maths et des pixels.", "https://github.com/godotengine/godot", ["cpp", "moteur3d", "gamedev"], ["v19"]);
post("maelys.dupont", "jeux-video", "Premier niveau de mon jeu de plateforme en pixel art 🎮 Le personnage, les pièces, les nuages en parallaxe : tout est fait main dans Aseprite puis animé dans Godot.", "https://github.com/godotengine/godot-demo-projects", ["godot", "pixelart", "leveldesign"], ["v07"]);
post("mathis.colin", "data-ia", "La règle 110 des automates cellulaires est Turing-complète. Je l'ai codée sur GPU avec CUDA pour générer des millions de cellules par seconde. C'est hypnotique.", "https://github.com/pytorch/pytorch", ["cuda", "gpu", "automate"], ["v15"]);
post("yanis.haddad", "jeux-video", "Le code de mon jeu de la vie en Rust, ligne par ligne. Les tests vérifient qu'un clignotant oscille bien : simple, mais ça m'a évité deux bugs de bord de grille.", "https://github.com/godotengine/godot", ["rust", "tests"], ["v20"]);
post("eva.marchand", "3d-motion", "Boucle parfaite en 4 secondes, exportée en GIF léger pour le web.", null, ["motiondesign", "gif"], ["g01"]);
post("jade.lambert", "reseaux", "Visualisation du trafic sur mon réseau de TP : on voit tout de suite le lien saturé.", "https://github.com/wireshark/wireshark", ["reseaux", "visualisation"], ["g02"]);
post("zoe.girard", "web", "Refonte du site d'une association de quartier : Svelte, aucune dépendance CSS, 14 Ko de JavaScript au total. Avant / après dans le carrousel.", "https://github.com/sveltejs/svelte", ["svelte", "performance"], ["i05", "i18"]);
post("nora.fontaine", "web", "Une API de réservation de salles : PostgreSQL avec contraintes d'exclusion pour éviter les doubles réservations, et Node.js derrière un load balancer. Le schéma d'architecture est dans le post.", "https://github.com/sveltejs/kit", ["postgresql", "nodejs", "api"], ["i04", "i16"]);
post("chloe.bernard", "data-ia", "Nettoyer avant de modéliser : 70 % du temps de mon projet est passé dans le pipeline de collecte et de nettoyage. Voici le schéma et le tableau de bord final.", "https://github.com/scikit-learn/scikit-learn", ["data", "pandas"], ["i10", "i17"]);
post("manon.roche", "data-ia", "Mon premier tableau de bord dbt + BigQuery pour suivre le stock d'un entrepôt lyonnais (données anonymisées). Les tests dbt m'ont sauvé la mise deux fois.", "https://github.com/dbt-labs/dbt-core", ["dbt", "analytics"], ["i07"]);
post("lea.martin", "cybersecurite", "Schéma de la segmentation réseau de mon lab : pare-feu, DMZ et réseau interne. Et le tableau de bord de modération que j'ai sécurisé pour un projet d'école (CSP, cookies HttpOnly, rate limiting).", "https://github.com/OWASP/CheatSheetSeries", ["securite", "reseau", "owasp"], ["i22", "i11"]);
post("enzo.faure", "cybersecurite", "Pipeline CI qui bloque le déploiement si Trivy trouve une faille critique dans l'image Docker. Ça a déjà bloqué 2 déploiements… à raison.", "https://github.com/OWASP/wstg", ["devsecops", "ci", "docker"], ["i21", "i03"]);
post("amel.benali", "mobile", "Appli de suivi de colis en Flutter : notifications, mode hors ligne et architecture avec une passerelle devant des microservices.", "https://github.com/flutter/flutter", ["flutter", "mobile"], ["i06", "i14"]);
post("theo.garnier", "web", "Mon premier vrai projet : une appli de planning pour mon club de basket. React + Expo pour la version mobile. Tous les conseils sont bienvenus !", "https://github.com/expo/expo", ["debutant", "react"], ["i09"]);
post("clara.henry", "web", "Une boutique en ligne de démonstration avec Supabase : authentification, panier, paiement simulé. J'ai passé beaucoup de temps sur la RLS pour que chacun ne voie que ses commandes.", "https://github.com/supabase/supabase", ["supabase", "react", "rls"], ["i08", "i12"]);
post("lena.robin", "robotique", "Détection de personnes sur la caméra d'un drone, alerte envoyée au sol en moins de 200 ms. Schéma de la chaîne et carte électronique.", "https://github.com/ArduPilot/ardupilot", ["drone", "embarque"], ["v22"]);
post("tom.garcia", "robotique", "Réseau de capteurs MQTT pour la serre de l'INSA : température, humidité, et un tableau de bord en temps réel. Le microcontrôleur tient 6 mois sur batterie.", "https://github.com/ros2/ros2", ["iot", "mqtt"], ["i15", "i27"]);
post("noah.blanc", "3d-motion", "Deux vues de ma ville procédurale en 3D isométrique : chaque immeuble est généré à partir d'un bruit de Perlin. Rendu Three.js, 60 images par seconde.", "https://github.com/blender/blender", ["threejs", "procedural"], ["i23", "i24"]);
post("ines.morel", "3d-motion", "Plan d'ensemble d'un quartier pour une scène de court-métrage d'animation.", null, ["3d", "animation"], ["i26"]);
post("adam.roux", "jeux-video", "Architecture du serveur de mon jeu multijoueur et vue du niveau 2. Le classement est mis à jour en temps réel.", "https://github.com/godotengine/godot", ["multijoueur", "gamedev"], ["i19", "i28"]);
post("mathis.colin", "robotique", "Carte de contrôle de mon robot suiveur de ligne : MCU, capteurs infrarouges et moteurs. Version 7 (les 6 premières ont grillé).", null, ["electronique", "robot"], ["i29"]);
post("louis.perrin", "robotique", "Simulation d'un réseau de capteurs LoRa dans une ville : où placer les passerelles pour tout couvrir avec le moins d'antennes ?", "https://github.com/ros2/ros2", ["lora", "simulation"], ["i30"]);

// Posts sans média (questions, annonces, conseils)
post("karim.brahimi", "jeux-video", "🎮 Ubisoft recrute ses alternants pour la rentrée 2027 : gameplay C++, technical art et outils web. Les offres sont dans l'onglet Opportunités.\n\nMontrez-nous vos projets, même petits, même pas finis : c'est ce qui compte le plus pour nous.", null, ["alternance", "recrutement", "gamedev"]);
post("karim.brahimi", "web", "Conseil du jour pour vos candidatures : un lien GitHub avec un README clair vaut mieux que dix projets sans explication. Dites ce que vous avez fait, ce que vous avez appris, et ce que vous feriez autrement.", null, ["conseil", "candidature"]);
post("nadia.ferhat", "cybersecurite", "Thales ouvre des alternances en cybersécurité (SOC, Paris) et en robotique embarquée (Toulouse). Les candidatures sont traitées par des humains, pas par un algorithme 😉", null, ["alternance", "cybersecurite"]);
post("julien.morel", "cybersecurite", "Chez Sopra Steria à Villeurbanne, on cherche un·e pentesteur·se junior en alternance pour janvier. Si vous faites des CTF, parlez-en dans votre candidature !", null, ["pentest", "alternance", "lyon"]);
post("elise.laurent", "mobile", "Doctolib recrute en alternance mobile (React Native) et en stage data. On regarde vos projets Sezam avant votre CV.", null, ["alternance", "mobile"]);
post("thomas.girard", "cybersecurite", "Capgemini Lyon : une alternance de consultant·e cybersécurité à pourvoir en janvier 2027. Profil curieux, à l'aise à l'oral, qui aime comprendre comment les choses cassent.", null, ["cybersecurite", "lyon"]);
post("sofia.rossi", "web", "Ce que je regarde en premier dans le projet d'un alternant : les messages de commit. Des commits clairs = quelqu'un avec qui il sera facile de travailler.", null, ["git", "conseil"]);
post("sofia.rossi", "web", "J'ai relu 12 projets Next.js d'étudiants ce mois-ci. Erreur la plus fréquente : tout mettre en \"use client\". Lisez la doc sur les Server Components, ça change tout.", "https://github.com/vercel/next.js", ["nextjs", "conseil"], ["v26"]);
post("mehdi.kaci", "mobile", "Flutter ou React Native pour votre premier projet mobile ? Les deux sont très bien. Choisissez celui qui vous fera finir le projet.", null, ["mobile", "conseil"]);
post("claire.vidal", "cybersecurite", "Une bonne façon d'apprendre la sécurité web : prendre l'OWASP Top 10, et pour chaque point, coder une petite appli vulnérable puis la corriger. Montrez les deux versions.", "https://github.com/OWASP/Top10", ["owasp", "apprendre"]);
post("claire.vidal", "cybersecurite", "Rappel : ne publiez jamais de clé d'API dans un dépôt public, même 5 minutes. Les robots scannent GitHub en continu.", null, ["securite", "github"]);
post("ilyes.bouzid", "web", "J'ai signé mon alternance chez Doctolib 🎉 Merci à tous ceux qui ont relu mes projets ici. Prochaine étape : apprendre Ruby on Rails !", null, ["alternance", "merci"]);
post("sami.lopez", "cybersecurite", "Question aux pros de la blue team : Suricata ou Zeek pour un premier projet de détection d'intrusion ? J'hésite.", null, ["blueteam", "question"]);
post("rayan.mercier", "web", "Kafka m'a appris une chose : un événement, c'est un fait qui s'est produit, pas un ordre. Mon projet de gestion de commandes est passé de 3 bugs par semaine à zéro.", "https://github.com/apache/kafka", ["kafka", "java"], ["v25"]);
post("julia.moreau", "mobile", "Je cherche un stage de 3 mois en développement mobile à partir de mars, à Nantes ou en télétravail. Mon portfolio est sur mon profil !", null, ["stage", "nantes"]);
post("lucas.petit", "cybersecurite", "Notre équipe a fini 4e sur 120 au CTF de l'école ce week-end 🏁 Mon writeup sur le challenge de reverse est sur GitHub.", "https://github.com/rapid7/metasploit-framework", ["ctf", "reverse"], ["v23"]);
post("bilal.amrani", "cybersecurite", "Analyse d'un malware de démonstration avec Ghidra : comment il se cache, comment il communique. Writeup complet sur mon GitHub.", "https://github.com/rapid7/metasploit-framework", ["reverse", "malware"], ["v24"]);
post("jade.lambert", "reseaux", "IPv6 n'est pas compliqué, il est juste différent. J'ai écrit une fiche d'une page pour mes camarades de promo, je la partage ici.", null, ["ipv6", "fiche"]);
post("zoe.girard", "web", "Petit rappel CSS : `gap` fonctionne aussi avec flexbox. Vous pouvez supprimer la moitié de vos marges.", null, ["css", "astuce"]);
post("chloe.bernard", "data-ia", "Je cherche un stage data de 6 mois à partir de février, à Lyon ou en télétravail. J'aime les projets où les données servent vraiment à décider quelque chose.", null, ["stage", "data"]);
post("sarah.nguyen", "data-ia", "Lecture de la semaine : comment expliquer les décisions d'un modèle aux personnes concernées. Sujet essentiel pour l'IA en entreprise.", null, ["ia", "explicabilite"]);
post("lea.martin", "web", "100 recommandations reçues ce mois-ci, merci ! 🙏 Je continue à publier mes audits de sécurité, et je cherche toujours une alternance en cybersécurité à Lyon pour janvier.", null, ["merci", "alternance"]);
post("yanis.haddad", "jeux-video", "Une étoile Sezam ⭐ 1 000 recommandations, je n'y croyais pas. Merci à tous ceux qui ont joué à mes prototypes et laissé des retours.", null, ["merci"]);
post("amel.benali", "mobile", "Astuce Flutter : utilisez `const` partout où c'est possible, vos listes vont défiler beaucoup plus vite.", null, ["flutter", "astuce"]);
post("nora.fontaine", "web", "Je cherche un CDI de développeuse full stack à Lyon pour juillet 2027. Svelte, Node.js, PostgreSQL, et l'envie d'apprendre le reste.", null, ["cdi", "lyon"]);
post("hugo.lefevre", "reseaux", "Ansible pour configurer 14 routeurs en 30 secondes : mon playbook est sur GitHub, avec les tests.", "https://github.com/FRRouting/frr", ["ansible", "automatisation"]);
post("malik.diallo", "web", "Accessibilité : j'ai navigué une journée entière au clavier, sans souris. Je n'ai jamais autant corrigé de bugs dans mon projet.", null, ["accessibilite"]);
post("manon.roche", "data-ia", "Mon conseil pour un premier projet data : partir d'une question concrète (« quand le métro est-il le plus bondé ? ») plutôt que d'un algorithme à la mode. Le reste suit.", null, ["data", "conseil"]);
post("noah.blanc", "3d-motion", "Qui est chaud pour une game jam de 48 h à Paris en janvier ? On cherche un ou une dev gameplay.", null, ["gamejam"], ["v28"]);

if (P.length !== 60) throw new Error(`60 posts attendus, ${P.length} écrits`);

// Dates : les posts avec média en premier dans le fil, mélangés, sur 3 semaines
const ordre = P.map((p, i) => ({ p, i, cle: hasard() + (p.medias.length ? 0 : 0.35) })).sort((a, b) => a.cle - b.cle);
ordre.forEach(({ p }, rang) => {
  p.heures = 1.5 + rang * 8.1 + hasard() * 4;
});
// Les deux posts « merci » ne doivent pas être les plus récents
P.forEach((p, i) => (p.id = id("6", i + 1)));

const DIMENSIONS = { video: [540, 960], image: [1200, 900], gif: [360, 640] };
const DUREES = { v01: 10, v02: 12, v03: 9, v04: 15, v05: 12, v06: 10, v07: 14, v08: 11, v09: 10, v10: 9, v11: 10, v12: 12 };
// Vraies vidéos (scripts/telecharger-videos-demo.mjs) : 10 secondes chacune.
for (let n = 13; n <= 28; n++) if (n !== 27) DUREES[`v${n}`] = 10;

// ---------------------------------------------------------------------------
// Offres (12)
// ---------------------------------------------------------------------------
const O = [
  ["ubisoft", "karim.brahimi", "Alternance — Développeur·se gameplay C++", "alternance", "jeux-video", "Lyon", "site", 24, "2027-09-01", "Bac+3", ["C++", "Unreal Engine", "Git"], "Rejoignez l'équipe gameplay d'un studio lyonnais : prototypage de mécaniques, outils de debug, optimisation. Vous travaillerez avec des game designers et des artistes."],
  ["ubisoft", "karim.brahimi", "Stage — Technical artist 3D", "stage", "3d-motion", "Montpellier", "hybride", 6, "2027-02-01", "Bac+4", ["Blender", "Python", "Shaders"], "Scripts d'outils pour les artistes, shaders, intégration d'assets dans le moteur."],
  ["ubisoft", "karim.brahimi", "Alternance — Développeur·se web outils internes", "alternance", "web", "Lyon", "hybride", 24, "2027-01-04", "Bac+3", ["React", "TypeScript", "Node.js"], "Des outils web pour les équipes de production : suivi des builds, tableaux de bord, automatisation."],
  ["thales", "nadia.ferhat", "Alternance — Analyste SOC", "alternance", "cybersecurite", "Paris", "site", 24, "2027-01-04", "Bac+3", ["SIEM", "Python", "Linux"], "Surveillance, analyse d'alertes et réponse à incident au sein d'un SOC."],
  ["thales", "nadia.ferhat", "Stage — Ingénieur·e réseaux 5G", "stage", "reseaux", "Toulouse", "site", 6, "2027-02-15", "Bac+5", ["5G", "Linux", "Python"], "Tests de performance et automatisation sur un banc 5G."],
  ["thales", "nadia.ferhat", "Alternance — Logiciel embarqué robotique", "alternance", "robotique", "Toulouse", "site", 36, "2027-09-01", "Bac+3", ["C++", "ROS 2", "Linux"], "Développement logiciel embarqué pour des robots d'inspection."],
  ["sopra", "julien.morel", "Alternance — Pentesteur·se junior", "alternance", "cybersecurite", "Villeurbanne", "hybride", 24, "2027-01-04", "Bac+3", ["Burp Suite", "Python", "OWASP"], "Tests d'intrusion d'applications web et mobiles, rédaction de rapports, sensibilisation."],
  ["sopra", "julien.morel", "Alternance — Développeur·se full stack Java / React", "alternance", "web", "Villeurbanne", "site", 24, "2027-09-01", "Bac+3", ["Java", "Spring", "React"], "Développement d'applications métier pour des clients du secteur public."],
  ["doctolib", "elise.laurent", "Alternance — Développeur·se mobile React Native", "alternance", "mobile", "Paris", "hybride", 24, "2027-09-01", "Bac+3", ["React Native", "TypeScript"], "L'appli patient : nouvelles fonctionnalités, accessibilité, performance."],
  ["doctolib", "elise.laurent", "Stage — Data analyst", "stage", "data-ia", "Paris", "hybride", 6, "2027-03-01", "Bac+4", ["SQL", "Python", "dbt"], "Analyses produit et tableaux de bord pour les équipes."],
  ["doctolib", "elise.laurent", "CDI — Développeur·se web junior", "cdi", "web", "Paris", "teletravail", null, "2027-07-01", "Bac+5", ["Ruby on Rails", "React"], "Premier CDI dans une équipe produit, en télétravail avec deux jours par mois à Paris."],
  ["capgemini", "thomas.girard", "Alternance — Consultant·e cybersécurité", "alternance", "cybersecurite", "Lyon", "site", 24, "2027-01-04", "Bac+3", ["ISO 27001", "EBIOS", "Python"], "Audits, analyses de risques et accompagnement de clients industriels."],
].map(([ent, auteur, titre, type, secteur, commune, mode, duree, debut, niveau, techs, description], i) => ({
  id: id("7", i + 1), ent, auteur, titre, type, secteur, commune, mode, duree, debut, niveau, techs, description, jours: 2 + i * 1.7,
}));

// ---------------------------------------------------------------------------
// Génération du SQL
// ---------------------------------------------------------------------------
const sql = [];
const ligne = (s) => sql.push(s);

ligne(`-- =============================================================================
-- Données de démo de Sezam (généré par scripts/generer-seed.mjs : ne pas modifier à la main).
-- Tout est marqué demo = true. Rejouable : les anciennes données de démo sont effacées.
--
-- Comptes de connexion (mot de passe : Demo2026!) :
--   etudiant@demo.fr   → Léa Martin, étudiante en cybersécurité à Lyon (Eugenia School)
--   recruteur@demo.fr  → Karim Brahimi, recruteur chez Ubisoft
--   ecole@demo.fr      → Camille Durand, admin d'Eugenia School
-- Les autres membres ont aussi le mot de passe Demo2026! (adresses @sezam-demo.test).
-- =============================================================================

delete from auth.users where email like '%@sezam-demo.test' or email in ('etudiant@demo.fr', 'recruteur@demo.fr', 'ecole@demo.fr');
delete from public.ecoles where demo;
delete from public.entreprises where demo;
delete from public.conversations where id::text like '90000000-%';
`);

ligne("-- Écoles et entreprises");
for (const e of ECOLES) ligne(`insert into public.ecoles (id, slug, nom, ville, description, formations, demo) values (${q(e.id)}, ${q(e.slug)}, ${q(e.nom)}, ${q(e.ville)}, ${q(e.description)}, ${tab(e.formations)}, true);`);
ligne(`update public.ecoles set code_invitation = 'EUGENIA2027' where slug = 'eugenia-school';`);
for (const e of ENTREPRISES) ligne(`insert into public.entreprises (id, slug, nom, description, site, secteurs, villes, demo) values (${q(e.id)}, ${q(e.slug)}, ${q(e.nom)}, ${q(e.description)}, ${q(e.site)}, ${tab(e.secteurs)}, ${tab(e.villes)}, true);`);

ligne("\n-- Comptes (auth) et profils");
ligne(`do $$ declare mdp text := extensions.crypt('Demo2026!', extensions.gen_salt('bf', 6)); begin`);
for (const m of MEMBRES) {
  const cree = il_y_a(m.anciennete * 24);
  ligne(`insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token) values ('00000000-0000-0000-0000-000000000000', ${q(m.id)}, 'authenticated', 'authenticated', ${q(m.email)}, mdp, now(), '{"provider":"email","providers":["email"]}', '{"seed":true}', ${cree}, now(), '', '', '', '', '', '', '', '');`);
  ligne(`insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values (gen_random_uuid(), ${q(m.id)}, ${q(m.id)}, jsonb_build_object('sub', ${q(m.id)}, 'email', ${q(m.email)}, 'email_verified', true), 'email', now(), now(), now());`);
}
ligne("end $$;");

MEMBRES.forEach((m, i) => {
  const c = C[m.commune];
  const ec = m.ecole ? ecole(m.ecole) : m.type === "ecole_admin" ? ecole("eugenia") : null;
  const verifie = m.type === "membre" && m.statut === "etudiant" && !!ec && !NON_CERTIFIES.includes(m.cle);
  const enLigne = i % 3 === 0 ? il_y_a(0.02) : i % 3 === 1 ? il_y_a(3) : il_y_a(26);
  ligne(`insert into public.profils (id, type, statut, pseudo, prenom, nom, accroche, titre, avatar_url, ecole_id, formation, eleve_verifie, entreprise_id, commune_insee, commune_nom, code_postal, departement, region, lat, lng, mobilite_km, regions_acceptees, teletravail_ok, recherche_contrats, rythme, disponibilite, secteurs, competences, github_pseudo, cv_url, vu_en_ligne_at, consentement_at, demo, created_at) values (${q(m.id)}, ${q(m.type)}, ${q(m.statut)}, ${q(m.cle)}, ${q(m.prenom)}, ${q(m.nom)}, ${q(m.accroche)}, ${q(m.titre)}, ${q(`/demo/avatars/${m.cle}.svg`)}, ${ec && m.type !== "ecole_admin" ? q(ec.id) : "null"}, ${q(m.formation ?? null)}, ${verifie}, ${m.entreprise ? q(entreprise(m.entreprise).id) : "null"}, ${q(c.insee)}, ${q(c.nom)}, ${q(c.code_postal)}, ${q(c.departement)}, ${q(c.region)}, ${c.lat}, ${c.lng}, ${m.mobilite ?? 30}, ${tab(m.regions)}, ${!!m.teletravail}, ${tab(m.contrats)}, ${q(m.rythme ?? null)}, ${q(m.dispo ?? null)}, ${tab(m.secteurs)}, ${tab(m.competences)}, ${q(m.github ?? null)}, ${q(m.cv ?? null)}, ${enLigne}, ${il_y_a(m.anciennete * 24)}, true, ${il_y_a(m.anciennete * 24)});`);
  if (verifie || (ec && NON_CERTIFIES.includes(m.cle))) {
    ligne(`insert into public.demandes_ecole (eleve_id, ecole_id, statut, created_at) values (${q(m.id)}, ${q(ec.id)}, ${verifie ? "'certifie'" : "'a_valider'"}, ${il_y_a(verifie ? m.anciennete * 24 : 30 + i)});`);
  }
});
ligne(`insert into public.ecole_admins (ecole_id, profil_id) values (${q(ecole("eugenia").id)}, ${q(M["camille.durand"].id)});`);

ligne("\n-- Expériences");
let nExp = 0;
const experience = (cle, poste, ent, ville, debut, fin, techs, desc) =>
  ligne(`insert into public.experiences (id, profil_id, poste, entreprise, ville, debut, fin, technologies, description) values (${q(id("d", ++nExp))}, ${q(M[cle].id)}, ${q(poste)}, ${q(ent)}, ${q(ville)}, ${q(debut)}, ${q(fin)}, ${tab(techs)}, ${q(desc)});`);
experience("lea.martin", "Stagiaire sécurité", "Mairie de Villeurbanne", "Villeurbanne", "2026-05-02", "2026-07-31", ["Nessus", "Python", "Active Directory"], "Inventaire des postes, scans de vulnérabilités, sensibilisation des agents au hameçonnage.");
experience("lea.martin", "Bénévole technique", "Association Code Lyon", "Lyon", "2025-09-01", null, ["WordPress", "Linux"], "Maintenance et sécurisation du site de l'association.");
experience("yanis.haddad", "Stagiaire développeur", "Studio indépendant", "Lyon", "2026-04-01", "2026-08-31", ["C++", "Godot"], "Prototypes de mécaniques de jeu et outils pour les level designers.");
experience("sarah.nguyen", "Stagiaire data", "Startup de mobilité", "Paris", "2026-04-15", "2026-08-15", ["Python", "SQL"], "Analyse des trajets et premiers modèles de prévision.");
experience("malik.diallo", "Développeur freelance", "Indépendant", "Saint-Denis", "2025-06-01", null, ["Next.js", "Tailwind"], "Sites vitrines pour des commerces du quartier.");
experience("tom.garcia", "Stagiaire robotique", "Laboratoire universitaire", "Villeurbanne", "2026-06-01", "2026-08-31", ["ROS 2", "C++"], "Navigation autonome d'un robot mobile.");
experience("sofia.rossi", "Lead développeuse web", "Agence produit", "Paris", "2021-03-01", null, ["React", "Next.js", "PostgreSQL"], "Encadrement d'une équipe de 6 développeurs et de 2 alternants.");
experience("mehdi.kaci", "Développeur mobile senior", "Éditeur de logiciels", "Lyon", "2020-01-06", null, ["Flutter", "Kotlin"], "Applis grand public, revue de code, mentorat.");
experience("claire.vidal", "Ingénieure sécurité", "Industrie aéronautique", "Toulouse", "2019-09-01", null, ["Pentest", "ISO 27001"], "Tests d'intrusion et accompagnement des équipes de développement.");
experience("karim.brahimi", "Talent acquisition", "Ubisoft", "Lyon", "2022-01-03", null, [], "Recrutement des alternants et des stagiaires tech.");

ligne("\n-- Abonnements (300)");
const abos = new Set();
const ajouterAbo = (a, b, cloche = false) => {
  if (a === b || abos.has(`${a}>${b}`)) return false;
  abos.add(`${a}>${b}`);
  ligne(`insert into public.abonnements (suiveur_id, suivi_id, cloche, created_at) values (${q(M[a].id)}, ${q(M[b].id)}, ${cloche}, ${il_y_a(entier(30, 900))});`);
  return true;
};
const cles = MEMBRES.filter((m) => m.type !== "ecole_admin").map((m) => m.cle);
// Léa suit beaucoup de monde (son onglet Abonnements est bien rempli), avec la cloche sur 3 comptes.
["yanis.haddad", "claire.vidal", "lucas.petit", "sofia.rossi", "karim.brahimi", "julien.morel", "hugo.lefevre", "bilal.amrani", "sami.lopez", "enzo.faure", "noah.blanc", "sarah.nguyen", "malik.diallo", "thomas.girard", "nadia.ferhat"].forEach((c, k) => ajouterAbo("lea.martin", c, k < 3));
cles.forEach((c, k) => { if (k % 2 === 0) ajouterAbo(c, "lea.martin"); });
cles.forEach((c) => ajouterAbo(c, "yanis.haddad"));
while (abos.size < 300) ajouterAbo(choisir(cles), choisir(cles));

ligne("\n-- Posts et médias");
P.forEach((p) => {
  ligne(`insert into public.posts (id, auteur_id, texte, github_url, secteur, hashtags, visibilite, demo, created_at) values (${q(p.id)}, ${q(M[p.auteur].id)}, ${q(p.texte)}, ${q(p.github)}, ${q(p.secteur)}, ${tab(p.hashtags)}, 'public', true, ${il_y_a(p.heures)});`);
  p.medias.forEach((nomMedia, ordreMedia) => {
    const type = nomMedia.startsWith("v") ? "video" : nomMedia.startsWith("g") ? "gif" : "image";
    const [l, h] = DIMENSIONS[type];
    const chemin = type === "video" ? `/demo/videos/${nomMedia}.mp4` : type === "gif" ? `/demo/gifs/${nomMedia}.gif` : `/demo/images/${nomMedia}.webp`;
    const couverture = type === "video" ? `/demo/videos/${nomMedia}.webp` : null;
    ligne(`insert into public.medias (post_id, type, chemin, couverture_chemin, largeur, hauteur, duree_s, ordre) values (${q(p.id)}, '${type}', ${q(chemin)}, ${q(couverture)}, ${l}, ${h}, ${type === "video" ? DUREES[nomMedia] : "null"}, ${ordreMedia});`);
  });
});

ligne("\n-- J'aime (400)");
const jaimes = new Set();
while (jaimes.size < 400) {
  // Les posts avec média et les plus récents reçoivent plus de J'aime
  const p = P[Math.floor(Math.pow(hasard(), 1.4) * P.length)];
  const qui = choisir(cles);
  const k = `${p.id}|${qui}`;
  if (jaimes.has(k) || M[qui].id === M[p.auteur].id) continue;
  jaimes.add(k);
  ligne(`insert into public.jaime (post_id, profil_id, created_at) values (${q(p.id)}, ${q(M[qui].id)}, ${il_y_a(p.heures * hasard())});`);
}

ligne("\n-- Commentaires (150, dont des réponses)");
const COMMENTAIRES = [
  "Super propre, bravo !", "Tu as mis combien de temps pour faire ça ?", "Le README est très clair, merci.", "Je garde ça pour mon prochain projet 🙌",
  "Tu pourrais ajouter des tests sur les cas limites ?", "Très beau rendu, c'est fait avec quoi ?", "Ça me donne envie de m'y mettre.",
  "Belle progression depuis ton dernier post !", "Tu as pensé à l'accessibilité au clavier ?", "Je partage avec ma promo.",
  "Quelle est la partie la plus difficile ?", "Excellent travail sur la doc.", "On en parle en message ? J'ai une idée pour la suite.",
  "Ça tourne sur mobile aussi ?", "Le schéma rend tout de suite les choses claires.", "Trop fort 🔥", "Tu as une démo en ligne ?",
  "C'est exactement ce que je cherchais pour mon TP.", "Comment tu gères les erreurs réseau ?", "Bravo pour la persévérance !",
];
const REPONSES = ["Merci beaucoup !", "Environ trois semaines, le soir.", "Bonne idée, je l'ajoute !", "Oui, c'est dans le README.", "Merci, ça me touche 🙏", "Je t'écris en message."];
const commentaires = [];
for (let k = 1; k <= 150; k++) {
  const parent = k > 20 && hasard() < 0.25 ? choisir(commentaires.filter((c) => !c.parent)) : null;
  const p = parent ? parent.post : P[Math.floor(Math.pow(hasard(), 1.3) * P.length)];
  let auteur = parent ? p.auteur : choisir(cles);
  if (!parent && auteur === p.auteur) auteur = choisir(cles.filter((c) => c !== p.auteur));
  const c = { id: id("8", k), post: p, parent: parent?.id ?? null, auteur, heures: (parent ? parent.heures : p.heures) * (0.2 + hasard() * 0.75) };
  commentaires.push(c);
  ligne(`insert into public.commentaires (id, post_id, auteur_id, parent_id, contenu, created_at) values (${q(c.id)}, ${q(p.id)}, ${q(M[auteur].id)}, ${q(c.parent)}, ${q(parent ? choisir(REPONSES) : choisir(COMMENTAIRES))}, ${il_y_a(c.heures)});`);
}

ligne("\n-- Recommandations réelles (avec message) ; le reste du compteur vient de recos_base");
const MOTS_RECO = [
  "Projet très solide, et une vraie capacité à expliquer ce qu'elle fait.", "Code propre et bien testé, je recommande sans hésiter.",
  "A pris en compte tous mes retours en une semaine. Rare !", "Curieux, rigoureux, et toujours prêt à aider les autres.",
  "Un des meilleurs projets étudiants que j'ai relus cette année.", "Excellente pédagogie dans ses posts.", "Très bon sens du détail.",
  null, null, null,
];
const recos = new Set();
const ajouterReco = (a, b, viaPost = true) => {
  const k = `${a}>${b}`;
  if (a === b || recos.has(k) || M[b].type !== "membre") return;
  recos.add(k);
  const postsCible = P.filter((p) => p.auteur === b);
  const p = viaPost && postsCible.length && hasard() < 0.7 ? choisir(postsCible) : null;
  ligne(`insert into public.recommandations (auteur_id, cible_id, post_id, message, created_at) values (${q(M[a].id)}, ${q(M[b].id)}, ${q(p?.id ?? null)}, ${q(choisir(MOTS_RECO))}, ${il_y_a(entier(2, 600))});`);
};
// Léa reçoit 24 recommandations réelles (dont celles de Claire, Sofia et Karim)
["claire.vidal", "sofia.rossi", "karim.brahimi", "julien.morel", "lucas.petit", "bilal.amrani", "hugo.lefevre", "enzo.faure", "sami.lopez", "yanis.haddad", "malik.diallo", "sarah.nguyen",
 "noah.blanc", "chloe.bernard", "tom.garcia", "nora.fontaine", "clara.henry", "theo.garnier", "zoe.girard", "ines.morel", "adam.roux", "rayan.mercier", "mehdi.kaci", "thomas.girard"].forEach((a) => ajouterReco(a, "lea.martin"));
cles.forEach((a) => ajouterReco(a, "yanis.haddad"));
while (recos.size < 230) ajouterReco(choisir(cles), choisir(cles.filter((c) => M[c].type === "membre")));

ligne("\n-- Offres (12)");
for (const o of O) {
  const c = C[o.commune];
  ligne(`insert into public.offres (id, entreprise_id, auteur_id, titre, type, secteur, commune_insee, commune_nom, code_postal, departement, region, lat, lng, mode, duree_mois, debut, niveau, description, technologies, statut, demo, created_at) values (${q(o.id)}, ${q(entreprise(o.ent).id)}, ${q(M[o.auteur].id)}, ${q(o.titre)}, ${q(o.type)}, ${q(o.secteur)}, ${q(c.insee)}, ${q(c.nom)}, ${q(c.code_postal)}, ${q(c.departement)}, ${q(c.region)}, ${c.lat}, ${c.lng}, ${q(o.mode)}, ${o.duree ?? "null"}, ${q(o.debut)}, ${q(o.niveau)}, ${q(o.description)}, ${tab(o.techs)}, 'ouverte', true, ${il_y_a(o.jours * 24)});`);
}

ligne("\n-- Candidatures (25)");
const CANDIDATURES = [
  [3, "lea.martin", "vue", "Bonjour, j'aimerais beaucoup construire des outils pour les équipes de production. Mes projets web sont sur mon profil."],
  [3, "clara.henry", "envoyee", "Passionnée par les outils internes et React, je serais ravie d'en discuter."],
  [3, "nora.fontaine", "discussion", null], [3, "theo.garnier", "envoyee", "Première candidature, très motivé !"],
  [3, "rayan.mercier", "non_retenue", null], [3, "malik.diallo", "entretien", "Disponible dès janvier."],
  [1, "yanis.haddad", "retenue", "Je joue aux jeux du studio depuis 10 ans, et je code des moteurs de jeu depuis 3 ans."],
  [1, "adam.roux", "entretien", null], [1, "maelys.dupont", "vue", null],
  [2, "ines.morel", "discussion", null], [2, "noah.blanc", "envoyee", null], [2, "eva.marchand", "non_retenue", null],
  [7, "lea.martin", "discussion", "Je fais des CTF et des audits sur mon lab depuis un an. Mes rapports sont sur GitHub."],
  [7, "lucas.petit", "envoyee", null], [7, "bilal.amrani", "entretien", null], [7, "sami.lopez", "vue", null],
  [12, "lea.martin", "envoyee", null], [12, "bilal.amrani", "envoyee", null],
  [9, "lina.chevalier", "retenue", null], [9, "amel.benali", "discussion", null],
  [10, "sarah.nguyen", "entretien", null], [10, "manon.roche", "envoyee", null],
  [5, "jade.lambert", "vue", null], [5, "hugo.lefevre", "envoyee", null],
  [6, "tom.garcia", "non_retenue", null],
];
CANDIDATURES.forEach(([n, membre, statut, message], k) => {
  const quand = entier(6, 200);
  ligne(`insert into public.candidatures (id, offre_id, membre_id, message, statut, created_at, maj_at) values (${q(id("b", k + 1))}, ${q(O[n - 1].id)}, ${q(M[membre].id)}, ${q(message)}, ${q(statut)}, ${il_y_a(quand)}, ${il_y_a(statut === "envoyee" ? quand : quand * 0.5)});`);
});
ligne(`insert into public.offres_enregistrees (membre_id, offre_id) values (${q(M["lea.martin"].id)}, ${q(O[3].id)}), (${q(M["lea.martin"].id)}, ${q(O[0].id)});`);

ligne("\n-- Conversations (12, dont 3 avec des recruteurs)");
const CONVERSATIONS = [
  ["karim.brahimi", "lea.martin", [
    ["karim.brahimi", "Bonjour Léa, j'ai vu votre candidature pour l'alternance outils web. Votre audit de lab m'a beaucoup plu."],
    ["lea.martin", "Bonjour Karim, merci beaucoup ! Les outils internes m'intéressent vraiment, surtout côté sécurité."],
    ["karim.brahimi", { type: "offre", ref: O[2].id }],
    ["karim.brahimi", "Seriez-vous disponible pour un premier échange de 20 minutes la semaine prochaine ?"],
  ]],
  ["julien.morel", "lea.martin", [
    ["julien.morel", "Bonjour Léa, votre profil correspond bien à notre alternance de pentest à Villeurbanne."],
    ["lea.martin", "Bonjour ! Avec plaisir, je vous ai envoyé ma candidature hier."],
    ["julien.morel", "Parfait. Pouvez-vous m'envoyer le lien de votre dernier rapport d'audit ?"],
    ["lea.martin", { type: "post", ref: P[0].id }],
  ]],
  ["karim.brahimi", "yanis.haddad", [
    ["karim.brahimi", "Yanis, félicitations : l'équipe gameplay a validé votre candidature 🎉"],
    ["yanis.haddad", "Merci énormément ! Je suis ravi."],
    ["karim.brahimi", "Je vous envoie le contrat d'alternance cette semaine."],
  ]],
  ["lucas.petit", "lea.martin", [
    ["lucas.petit", "Tu viens au CTF de samedi ?"], ["lea.martin", "Oui ! On se met en équipe ?"], ["lucas.petit", "Carrément, je prends le reverse 😄"],
  ]],
  ["sofia.rossi", "lea.martin", [
    ["sofia.rossi", "J'ai relu ton script d'audit : très propre. Pense à ajouter une option pour exporter en JSON."],
    ["lea.martin", "Merci pour la relecture ! Je l'ajoute ce soir."],
    ["sofia.rossi", "Et je t'ai recommandée, tu le mérites."],
  ]],
  ["yanis.haddad", "lea.martin", [
    ["yanis.haddad", "Tu pourrais regarder la sécurité de mon serveur de jeu multijoueur ?"], ["lea.martin", "Avec plaisir, envoie-moi le dépôt."],
  ]],
  ["chloe.bernard", "sarah.nguyen", [["chloe.bernard", "Ton projet sur les TER est génial. Tu as utilisé quelles données météo ?"], ["sarah.nguyen", "Celles de Météo-France, en open data !"]]],
  ["malik.diallo", "zoe.girard", [["malik.diallo", "Ton site en 14 Ko de JS, respect."], ["zoe.girard", "Merci ! Svelte fait le gros du travail 😄"]]],
  ["tom.garcia", "lena.robin", [["tom.garcia", "On compare nos approches de détection sur drone ?"], ["lena.robin", "Oui, appel jeudi ?"]]],
  ["ines.morel", "noah.blanc", [["noah.blanc", "Partante pour la game jam ?"], ["ines.morel", "Grave, je fais les animations !"]]],
  ["adam.roux", "maelys.dupont", [["maelys.dupont", "Ton moteur 3D est fou. Tu l'as fait en combien de temps ?"], ["adam.roux", "Deux mois de soirées 😅"]]],
  ["hugo.lefevre", "jade.lambert", [["jade.lambert", "Tu as une fiche sur OSPF ?"], ["hugo.lefevre", "Je t'envoie la mienne !"], ["hugo.lefevre", { type: "post", ref: P[8].id }]]],
];
let nMsg = 0;
CONVERSATIONS.forEach(([a, b, messages], k) => {
  const conv = id("9", k + 1);
  const depart = 4 + k * 9;
  ligne(`insert into public.conversations (id, created_at, dernier_message_at) values (${q(conv)}, ${il_y_a(depart + 1)}, ${il_y_a(depart)});`);
  ligne(`insert into public.participants (conversation_id, profil_id, dernier_lu_at) values (${q(conv)}, ${q(M[a].id)}, ${il_y_a(depart + 1)}), (${q(conv)}, ${q(M[b].id)}, ${il_y_a(depart + 1)});`);
  messages.forEach(([auteur, contenu], j) => {
    const heures = depart + (messages.length - j) * 0.35;
    const carte = typeof contenu === "object";
    ligne(`insert into public.messages (id, conversation_id, auteur_id, contenu, type, ref_id, created_at) values (${q(id("a", ++nMsg))}, ${q(conv)}, ${q(M[auteur].id)}, ${q(carte ? "" : contenu)}, ${q(carte ? contenu.type : "texte")}, ${q(carte ? contenu.ref : null)}, ${il_y_a(heures)});`);
  });
  // Lu par les deux, sauf les 3 dernières conversations de Léa (non lues pour la démo)
  const nonLu = b === "lea.martin" && k < 2;
  ligne(`update public.participants set dernier_lu_at = ${nonLu ? il_y_a(depart + 10) : "now()"} where conversation_id = ${q(conv)}${nonLu ? ` and profil_id = ${q(M[b].id)}` : ""};`);
});

ligne("\n-- Espace école : alternances (5 à valider, 4 validées) et 2 demandes de certification");
mkdirSync("public/demo/preuves", { recursive: true });
const ALTERNANCES = [
  ["malik.diallo", "Agence Pixel Nord", "2027-01-04", "a_valider"], ["sarah.nguyen", "Capgemini", "2027-09-01", "a_valider"],
  ["lucas.petit", "Sopra Steria", "2027-01-04", "sans_preuve"], ["adam.roux", "Studio indépendant lyonnais", "2027-09-01", "a_valider"],
  ["sami.lopez", "Mairie de Lyon", "2027-01-04", "sans_preuve"],
  ["ilyes.bouzid", "Doctolib", "2026-11-03", "validee"], ["manon.roche", "Sopra Steria", "2026-10-05", "validee"],
  ["lina.chevalier", "Doctolib", "2026-11-03", "validee"], ["noah.blanc", "Ubisoft", "2026-10-12", "validee"],
];
ALTERNANCES.forEach(([cle, ent, debut, statut], k) => {
  const preuve = statut === "sans_preuve" ? null : `/demo/preuves/contrat-${cle}.pdf`;
  if (preuve) writeFileSync(`public${preuve}`, pdfSimple(["Contrat d'apprentissage (demonstration)", `${M[cle].prenom} ${M[cle].nom}`, `Entreprise : ${ent}`, `Debut : ${debut}`, "Document fictif genere pour la demo Sezam"]));
  ligne(`insert into public.alternances (id, eleve_id, ecole_id, entreprise, debut, preuve_chemin, statut, created_at) values (${q(id("c", k + 1))}, ${q(M[cle].id)}, ${q(ecole("eugenia").id)}, ${q(ent)}, ${q(debut)}, ${q(preuve)}, ${q(statut)}, ${il_y_a(entier(10, 300))});`);
});

ligne("\n-- Vues de profil (carte « mon profil »)");
for (let k = 0; k < 160; k++) {
  const cible = k < 40 ? "lea.martin" : choisir(cles);
  const qui = k < 6 ? ["karim.brahimi", "julien.morel", "thomas.girard", "karim.brahimi", "nadia.ferhat", "sofia.rossi"][k] : choisir(cles);
  if (qui === cible) continue;
  ligne(`insert into public.vues_profil (profil_id, vu_par, created_at) values (${q(M[cible].id)}, ${q(M[qui].id)}, ${il_y_a(entier(1, 700))});`);
}

ligne(`
-- Compteurs de recommandations : recommandations réelles + base « historique » de démo
-- pour atteindre le nombre visé (entre 10 et 1 200 ; Yanis dépasse 1 000 → étoile).`);
for (const m of MEMBRES.filter((x) => x.recos > 0)) {
  ligne(`update public.profils set recos_base = jsonb_build_object(${q(m.secteurs[0])}, greatest(${m.recos} - (select count(*) from public.recommandations where cible_id = ${q(m.id)} and compte), 0)) where id = ${q(m.id)};`);
}
ligne(`do $$ declare r record; begin for r in select id from public.profils where demo loop perform prive.recalculer_recos(r.id); end loop; end $$;`);

ligne(`
-- Les notifications créées par les triggers prennent la date de l'événement d'origine.
update public.notifications n set created_at = j.created_at from public.jaime j, public.posts p
  where n.type = 'jaime' and n.ref_id = j.post_id and n.acteur_id = j.profil_id and p.id = j.post_id;
update public.notifications n set created_at = c.created_at from public.commentaires c
  where n.type in ('commentaire', 'reponse') and n.ref_id = c.post_id and n.acteur_id = c.auteur_id;
update public.notifications n set created_at = a.created_at from public.abonnements a
  where n.type = 'abonnement' and n.acteur_id = a.suiveur_id and n.profil_id = a.suivi_id;
update public.notifications n set created_at = r.created_at from public.recommandations r
  where n.type = 'recommandation' and n.acteur_id = r.auteur_id and n.profil_id = r.cible_id;
update public.notifications n set created_at = m.created_at from public.messages m
  where n.type = 'message' and n.ref_id = m.conversation_id and n.acteur_id = m.auteur_id;
update public.notifications n set created_at = p.created_at from public.posts p
  where n.type = 'nouveau_post' and n.ref_id = p.id;
update public.notifications n set created_at = c.created_at from public.candidatures c
  where n.type = 'nouvelle_candidature' and n.ref_id = c.id;
-- Les notifications de plus de 2 jours sont lues.
update public.notifications set lu = true where created_at < now() - interval '2 days';
`);

writeFileSync("supabase/seed.sql", sql.join("\n") + "\n");
console.log(`seed.sql : ${MEMBRES.length} comptes, ${P.length} posts, ${O.length} offres, ${CANDIDATURES.length} candidatures, ${CONVERSATIONS.length} conversations, ${recos.size} recommandations réelles, ${abos.size} abonnements.`);
