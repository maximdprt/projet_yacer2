// Charge (ou recharge) les données de démo sur le projet Supabase lié, puis remplace le mot de
// passe de tous les comptes de démo par le secret DEMO_MOT_DE_PASSE (.env.local, jamais commité).
//
// Pourquoi : l'app ouvre directement le réseau social avec un compte de démo partagé (proxy.ts).
// Personne d'autre que le serveur ne doit pouvoir se connecter à ces comptes.
// Usage : npm run demo:charger   (la CLI Supabase doit être connectée et le projet lié)

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const secret = process.env.DEMO_MOT_DE_PASSE;
if (!secret || secret.length < 24) throw new Error("DEMO_MOT_DE_PASSE manquant ou trop court dans .env.local");

const supabase = (fichier) =>
  execFileSync("npx", ["supabase@latest", "db", "query", "--remote", "--yes", "-f", fichier], { stdio: ["ignore", "ignore", "inherit"], shell: true });

console.log("1/2 Données de démo (supabase/seed.sql)…");
supabase("supabase/seed.sql");

console.log("2/2 Mots de passe des comptes de démo…");
const dossier = mkdtempSync(path.join(tmpdir(), "sezam-"));
const fichier = path.join(dossier, "mdp.sql");
const echappe = secret.replace(/'/g, "''");
writeFileSync(
  fichier,
  `update auth.users set encrypted_password = extensions.crypt('${echappe}', extensions.gen_salt('bf', 10))
   where id in (select id from public.profils where demo);`,
);
try {
  supabase(fichier);
} finally {
  rmSync(dossier, { recursive: true, force: true });
}
console.log("Démo prête.");
