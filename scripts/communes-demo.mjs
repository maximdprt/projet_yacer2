// Récupère une fois les communes utilisées par les données de démo sur geo.api.gouv.fr
// (API publique et gratuite du gouvernement, sans clé) et les enregistre dans
// scripts/communes-demo.json, pour que le seed soit reproductible hors ligne.
// Usage : node scripts/communes-demo.mjs

import { writeFileSync } from "node:fs";

// [nom, code du département] : le département lève les ambiguïtés (Saint-Denis…).
const COMMUNES = [
  ["Paris", "75"], ["Lyon", "69"], ["Villeurbanne", "69"], ["Vénissieux", "69"], ["Bron", "69"], ["Caluire-et-Cuire", "69"],
  ["Écully", "69"], ["Montpellier", "34"], ["Castelnau-le-Lez", "34"], ["Toulouse", "31"], ["Blagnac", "31"],
  ["Montreuil", "93"], ["Saint-Denis", "93"], ["Boulogne-Billancourt", "92"], ["Nanterre", "92"], ["Issy-les-Moulineaux", "92"],
  ["Vincennes", "94"], ["Créteil", "94"], ["Versailles", "78"], ["Massy", "91"], ["Grenoble", "38"], ["Saint-Étienne", "42"],
  ["Annecy", "74"], ["Clermont-Ferrand", "63"], ["Marseille", "13"], ["Nantes", "44"], ["Bordeaux", "33"], ["Lille", "59"], ["Rennes", "35"],
];

const resultat = {};
for (const [nom, dep] of COMMUNES) {
  const url = `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(nom)}&codeDepartement=${dep}&fields=nom,code,codesPostaux,centre,departement,region&format=json`;
  const liste = await (await fetch(url)).json();
  const c = liste.find((x) => x.nom.toLowerCase() === nom.toLowerCase()) ?? liste[0];
  if (!c) throw new Error(`Commune introuvable : ${nom}`);
  resultat[nom] = {
    nom: c.nom,
    insee: c.code,
    code_postal: c.codesPostaux[0],
    departement: c.departement.nom,
    region: c.region.nom,
    lat: c.centre.coordinates[1],
    lng: c.centre.coordinates[0],
  };
  console.log(`${c.nom} ${c.code} ${c.codesPostaux[0]} ${c.departement.nom} ${c.region.nom}`);
}
writeFileSync("scripts/communes-demo.json", JSON.stringify(resultat, null, 2) + "\n");
