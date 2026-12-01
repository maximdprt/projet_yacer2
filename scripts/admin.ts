/**
 * Administration en ligne de commande (il n'y a pas d'écran admin dans la V1).
 * Utilise la clé service_role lue dans .env.local : à lancer uniquement sur le
 * poste d'un membre de l'équipe. Usage :
 *
 *   npm run admin -- verifier-pro <pseudo>
 *   npm run admin -- inviter-pro <email> <prenom> <entreprise> <poste> [domaines,séparés,par,virgules]
 *   npm run admin -- ajouter-admin-ecole <pseudo> <ecole_id>
 *   npm run admin -- creer-ecole "<nom>" "<ville>"
 *   npm run admin -- traiter-signalement <id>
 *   npm run admin -- purger-demo
 *   npm run admin -- tache-test [--echouer]
 *   npm run admin -- lien-connexion <email>   (comptes démo : lien de connexion affiché ici, aucun e-mail)
 *
 * Remarque : on n'importe pas lib/supabase/admin.ts (protégé par « server-only »,
 * réservé à Next.js) ; on crée le client ici.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !cle) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être définis (.env.local).");
  process.exit(1);
}
const admin = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });

function arreter(message: string): never {
  console.error(`✖ ${message}`);
  process.exit(1);
}

async function idDepuisPseudo(pseudo: string): Promise<string> {
  const { data, error } = await admin.from("profils").select("id").eq("pseudo", pseudo).maybeSingle();
  if (error) arreter(error.message);
  if (!data) arreter(`Aucun membre avec le pseudo « ${pseudo} ».`);
  return data.id as string;
}

async function verifierPro(pseudo?: string) {
  if (!pseudo) arreter("Usage : verifier-pro <pseudo>");
  const id = await idDepuisPseudo(pseudo);
  const { data: profil } = await admin.from("profils").select("statut").eq("id", id).single();
  if (profil?.statut !== "en_poste") arreter("Seul un membre « en poste » peut recevoir le badge Pro vérifié.");
  const { error } = await admin.from("profils").update({ pro_verifie: true }).eq("id", id);
  if (error) arreter(error.message);
  console.log(`✔ ${pseudo} est maintenant Pro vérifié.`);
}

async function ajouterAdminEcole(pseudo?: string, ecoleId?: string) {
  if (!pseudo || !ecoleId) arreter("Usage : ajouter-admin-ecole <pseudo> <ecole_id>");
  const id = await idDepuisPseudo(pseudo);
  const { error } = await admin.from("ecole_admins").upsert({ ecole_id: ecoleId, profil_id: id });
  if (error) arreter(error.message);
  console.log(`✔ ${pseudo} administre maintenant l'école ${ecoleId}.`);
}

async function creerEcole(nom?: string, ville?: string) {
  if (!nom) arreter('Usage : creer-ecole "<nom>" "<ville>"');
  const { data, error } = await admin.from("ecoles").insert({ nom, ville: ville ?? null }).select("id, code_invitation").single();
  if (error) arreter(error.message);
  console.log(`✔ École créée : id ${data.id}, code d'invitation ${data.code_invitation}`);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "<SITE_URL>").replace(/\/$/, "");
  console.log(`  Lien à envoyer à la promo : ${site}/rejoindre/${data.code_invitation}`);
}

// Invitation d'un pro (l'équipe a obtenu son accord AVANT). Le trigger SQL envoie
// l'e-mail d'invitation ; à l'inscription, le profil est prérempli et Pro vérifié.
async function inviterPro(email?: string, prenom?: string, entreprise?: string, poste?: string, domaines?: string) {
  if (!email || !prenom || !entreprise || !poste) {
    arreter('Usage : inviter-pro <email> <prenom> "<entreprise>" "<poste>" [domaines,séparés,par,virgules]');
  }
  const { data, error } = await admin
    .from("invitations")
    .insert({
      email: email.trim().toLowerCase(),
      prenom,
      entreprise,
      poste,
      domaines: (domaines ?? "").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean),
      invite_par: "scripts/admin.ts",
    })
    .select("id")
    .single();
  if (error) arreter(error.code === "23505" ? "Une invitation est déjà en cours pour cette adresse." : error.message);
  console.log(`✔ Invitation créée (${data.id}). L'e-mail part par la file de tâches dans la minute.`);
}

async function traiterSignalement(id?: string) {
  if (!id) arreter("Usage : traiter-signalement <id>");
  const { data: s, error } = await admin.from("signalements").select("*").eq("id", id).maybeSingle();
  if (error) arreter(error.message);
  if (!s) arreter("Signalement introuvable.");
  // Affichage local uniquement, dans le terminal de l'équipe.
  console.log("Signalement :", { cible_type: s.cible_type, cible_id: s.cible_id, raison: s.raison, cree_le: s.created_at });
  const { error: errMaj } = await admin.from("signalements").update({ statut: "traite" }).eq("id", id);
  if (errMaj) arreter(errMaj.message);
  console.log("✔ Marqué comme traité. Si le contenu enfreint les règles, supprime-le depuis le tableau de bord Supabase.");
}

async function purgerDemo() {
  const { data, error } = await admin.rpc("purger_demo");
  if (error) arreter(error.message);
  console.log("✔ Données de démo supprimées :", data);
}

async function tacheTest(echouer: boolean) {
  const { data, error } = await admin
    .from("taches")
    .insert({ type: "test", donnees: { echouer } })
    .select("id")
    .single();
  if (error) arreter(error.message);
  console.log(`✔ Tâche de test créée (${data.id}). Le worker la traitera dans la minute.`);
}

// Les comptes démo ont des adresses @demo.example.com : aucun e-mail n'arrive.
// Cette commande génère un lien de connexion à usage unique, affiché dans le terminal.
async function lienConnexion(email?: string) {
  if (!email) arreter("Usage : lien-connexion <email>");
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) arreter(error.message);
  const jeton = data.properties?.hashed_token;
  if (!jeton) arreter("Lien non généré.");
  console.log(`✔ Lien à ouvrir dans le navigateur (usage unique) :
  ${site}/auth/confirm?token_hash=${jeton}&type=magiclink&suite=/fil`);
}

async function principal() {
  const [commande, ...args] = process.argv.slice(2);
  switch (commande) {
    case "verifier-pro":
      return verifierPro(args[0]);
    case "inviter-pro":
      return inviterPro(args[0], args[1], args[2], args[3], args[4]);
    case "ajouter-admin-ecole":
      return ajouterAdminEcole(args[0], args[1]);
    case "creer-ecole":
      return creerEcole(args[0], args[1]);
    case "traiter-signalement":
      return traiterSignalement(args[0]);
    case "purger-demo":
      return purgerDemo();
    case "tache-test":
      return tacheTest(args.includes("--echouer"));
    case "lien-connexion":
      return lienConnexion(args[0]);
    default:
      console.log(
        "Commandes : verifier-pro <pseudo> · inviter-pro <email> <prenom> <entreprise> <poste> [domaines] · ajouter-admin-ecole <pseudo> <ecole_id> · creer-ecole <nom> <ville> · traiter-signalement <id> · purger-demo · tache-test [--echouer] · lien-connexion <email>",
      );
      process.exit(commande ? 1 : 0);
  }
}

principal().catch((e) => arreter(e instanceof Error ? e.message : String(e)));
