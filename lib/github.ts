import "server-only";
import { analyserUrlGithub } from "@/lib/utils";

/**
 * Lecture d'un dépôt GitHub PUBLIC via l'API REST (jeton en lecture seule).
 * Rien n'est stocké : le contenu sert uniquement à produire le résumé IA.
 * Limites (section 9) : README 6 000 car., arborescence 200 chemins,
 * 2 fichiers principaux de 3 000 car., 15 000 car. au total.
 */

const API = "https://api.github.com";
const LIMITE_README = 6000;
const LIMITE_CHEMINS = 200;
const LIMITE_FICHIER = 3000;
const NB_FICHIERS_PRINCIPAUX = 2;
const LIMITE_TOTALE = 15000;

/** Dépôt privé, introuvable ou URL invalide : on ne retente pas. */
export class DepotIndisponible extends Error {
  constructor(message = "Dépôt privé ou introuvable.") {
    super(message);
    this.name = "DepotIndisponible";
  }
}

export type InfosDepot = {
  public: boolean;
  nom?: string;
  description?: string | null;
  etoiles?: number;
  langage?: string | null;
};

export type ContenuDepot = {
  nomComplet: string;
  description: string | null;
  langage: string | null;
  sujets: string[];
  readme: string;
  arborescence: string[];
  fichiers: { chemin: string; contenu: string }[];
};

function entetes(): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "porte-v1",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function appelGithub(chemin: string, accept?: string): Promise<Response> {
  const h = entetes() as Record<string, string>;
  if (accept) h.Accept = accept;
  return fetch(`${API}${chemin}`, { headers: h, cache: "no-store" });
}

type RepoApi = {
  full_name: string;
  private: boolean;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  default_branch: string;
  topics?: string[];
};

async function lireMetadonnees(url: string): Promise<RepoApi> {
  const r = analyserUrlGithub(url);
  if (!r) throw new DepotIndisponible("URL GitHub invalide.");
  const reponse = await appelGithub(`/repos/${r.owner}/${r.repo}`);
  if (reponse.status === 404 || reponse.status === 403 || reponse.status === 451) {
    // Sans jeton, un dépôt privé répond 404 : on ne distingue pas, c'est voulu.
    throw new DepotIndisponible();
  }
  if (!reponse.ok) throw new Error(`GitHub a répondu ${reponse.status}`);
  const repo = (await reponse.json()) as RepoApi;
  if (repo.private) throw new DepotIndisponible();
  return repo;
}

/** Vérifie en direct qu'un dépôt est public (formulaire de publication). */
export async function verifierDepotPublic(url: string): Promise<InfosDepot> {
  try {
    const repo = await lireMetadonnees(url);
    return {
      public: true,
      nom: repo.full_name,
      description: repo.description,
      etoiles: repo.stargazers_count,
      langage: repo.language,
    };
  } catch (e) {
    if (e instanceof DepotIndisponible) return { public: false };
    throw e;
  }
}

/** Fichiers « principaux » probables, par ordre de préférence. */
const CANDIDATS_PRINCIPAUX = [
  /^package\.json$/,
  /^pyproject\.toml$/,
  /^requirements\.txt$/,
  /^go\.mod$/,
  /^Cargo\.toml$/,
  /^pom\.xml$/,
  /^composer\.json$/,
  /^(src\/)?(main|index|app|server)\.(ts|tsx|js|jsx|py|go|rs|java|php|rb)$/,
  /^src\/(main|index|app|lib)\.(ts|tsx|js|jsx|py|go|rs)$/,
  /^app\/(page|layout)\.(tsx|jsx)$/,
];

function tronquer(texte: string, max: number) {
  return texte.length > max ? texte.slice(0, max) + "\n[…tronqué]" : texte;
}

async function lireFichierBrut(owner: string, repo: string, chemin: string): Promise<string | null> {
  const reponse = await appelGithub(
    `/repos/${owner}/${repo}/contents/${chemin.split("/").map(encodeURIComponent).join("/")}`,
    "application/vnd.github.raw+json",
  );
  if (!reponse.ok) return null;
  return reponse.text();
}

/** Lit le contenu utile du dépôt, dans les limites de taille. */
export async function lireDepot(url: string): Promise<ContenuDepot> {
  const repo = await lireMetadonnees(url);
  const [owner, nom] = repo.full_name.split("/");

  // README (rendu brut)
  let readme = "";
  const reponseReadme = await appelGithub(`/repos/${owner}/${nom}/readme`, "application/vnd.github.raw+json");
  if (reponseReadme.ok) readme = tronquer(await reponseReadme.text(), LIMITE_README);

  // Arborescence (récursive, limitée)
  let arborescence: string[] = [];
  const reponseArbre = await appelGithub(
    `/repos/${owner}/${nom}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`,
  );
  if (reponseArbre.ok) {
    const arbre = (await reponseArbre.json()) as { tree?: { path: string; type: string }[] };
    arborescence = (arbre.tree ?? [])
      .filter((n) => n.type === "blob" && !/(^|\/)(node_modules|\.git|dist|build|vendor)\//.test(n.path))
      .map((n) => n.path)
      .slice(0, LIMITE_CHEMINS);
  }

  // Fichiers principaux (au plus 2)
  const choisis: string[] = [];
  for (const motif of CANDIDATS_PRINCIPAUX) {
    const trouve = arborescence.find((c) => motif.test(c) && !choisis.includes(c));
    if (trouve) choisis.push(trouve);
    if (choisis.length >= NB_FICHIERS_PRINCIPAUX) break;
  }
  const fichiers: { chemin: string; contenu: string }[] = [];
  for (const chemin of choisis) {
    const contenu = await lireFichierBrut(owner, nom, chemin);
    if (contenu) fichiers.push({ chemin, contenu: tronquer(contenu, LIMITE_FICHIER) });
  }

  // Respect du total de 15 000 caractères : on réduit d'abord les fichiers, puis l'arborescence.
  const taille = () =>
    readme.length + arborescence.join("\n").length + fichiers.reduce((s, f) => s + f.contenu.length, 0);
  while (taille() > LIMITE_TOTALE && fichiers.length > 0) fichiers.pop();
  while (taille() > LIMITE_TOTALE && arborescence.length > 20) arborescence = arborescence.slice(0, arborescence.length - 20);
  if (taille() > LIMITE_TOTALE) readme = tronquer(readme, Math.max(0, LIMITE_TOTALE - arborescence.join("\n").length));

  return {
    nomComplet: repo.full_name,
    description: repo.description,
    langage: repo.language,
    sujets: repo.topics ?? [],
    readme,
    arborescence,
    fichiers,
  };
}
