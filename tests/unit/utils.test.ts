// Utilitaires : liens GitHub (format seulement, aucun appel à l'API), noms, listes.
import { describe, expect, it } from "vitest";
import { analyserUrlGithub, apercuGithub, avatarGithub, initiales, nomCourt, versListe } from "@/lib/utils";

describe("analyserUrlGithub (seule vérification faite sur un dépôt : le format)", () => {
  it("accepte https://github.com/<owner>/<repo>", () => {
    expect(analyserUrlGithub("https://github.com/octocat/Hello-World")).toEqual({ owner: "octocat", repo: "Hello-World" });
    expect(analyserUrlGithub("https://github.com/vercel/next.js/")).toEqual({ owner: "vercel", repo: "next.js" });
    expect(analyserUrlGithub("  https://github.com/a-b/c_d.git ")).toEqual({ owner: "a-b", repo: "c_d" });
  });

  it("refuse tout le reste", () => {
    for (const url of [
      "http://github.com/octocat/Hello-World",
      "https://gitlab.com/octocat/Hello-World",
      "https://github.com/octocat",
      "https://github.com/octocat/Hello-World/tree/main",
      "https://github.com.evil.example/octocat/x",
      "javascript:alert(1)",
      "",
    ]) {
      expect(analyserUrlGithub(url), url).toBeNull();
    }
  });
});

describe("images publiques chargées par le navigateur", () => {
  it("construit l'aperçu Open Graph de GitHub", () => {
    expect(apercuGithub("https://github.com/octocat/Hello-World")).toBe(
      "https://opengraph.githubassets.com/1/octocat/Hello-World",
    );
    expect(apercuGithub("https://exemple.test/x")).toBeNull();
  });

  it("construit l'avatar GitHub, ou rien sans pseudo", () => {
    expect(avatarGithub("octocat", 64)).toBe("https://github.com/octocat.png?size=64");
    expect(avatarGithub(null)).toBeNull();
  });
});

describe("noms", () => {
  it("nom court « Karim B. » et initiales", () => {
    expect(nomCourt("Karim", "brahimi")).toBe("Karim B.");
    expect(initiales("léa", "martin")).toBe("LM");
  });
});

describe("versListe", () => {
  it("nettoie, dédoublonne sans tenir compte de la casse, et limite", () => {
    expect(versListe(" React, node ,react,, Postgres ")).toEqual(["React", "node", "Postgres"]);
    expect(versListe("a,b,c,d", 2)).toEqual(["a", "b"]);
    expect(versListe(null)).toEqual([]);
  });
});
