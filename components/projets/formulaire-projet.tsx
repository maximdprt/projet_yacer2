"use client";

import { useActionState, useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { modifierProjet, publierProjet } from "@/lib/actions/projets";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Aide, CaseACocher, Input, Label, MessageFormulaire, RappelSensible, Select, Textarea } from "@/components/ui/champs";
import type { Onglet, Projet, ResultatAction } from "@/lib/types";

const REGEX_GITHUB = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/;

type EtatDepot =
  | { etat: "vide" }
  | { etat: "format" }
  | { etat: "verification" }
  | { etat: "public"; nom?: string; description?: string | null }
  | { etat: "prive" }
  | { etat: "erreur" };

/**
 * Formulaire de publication / modification d'un projet.
 * Le lien GitHub est vérifié EN DIRECT (dépôt public ?) ; le serveur revérifie à l'envoi.
 */
export function FormulaireProjet({ projet, onglets }: { projet?: Projet; onglets: Onglet[] }) {
  const modification = !!projet;
  const [etat, action, enCours] = useActionState<ResultatAction<string> | null, FormData>(
    modification ? modifierProjet : publierProjet,
    null,
  );
  const [githubUrl, setGithubUrl] = useState(projet?.github_url ?? "");
  const [construitAvec, setConstruitAvec] = useState<string>(projet?.construit_avec ?? "sans_ia");

  // État immédiat (sans réseau), calculé pendant le rendu : vide, mauvais format, ou lien inchangé.
  const urlPropre = githubUrl.trim().replace(/\.git$/, "").replace(/\/$/, "");
  const etatImmediat: EtatDepot | null = !urlPropre
    ? { etat: "vide" }
    : !REGEX_GITHUB.test(urlPropre)
      ? { etat: "format" }
      : projet && urlPropre === projet.github_url
        ? { etat: "public" }
        : null;
  const aVerifier = etatImmediat === null;

  // Résultat de la vérification réseau, mémorisé avec l'URL vérifiée.
  const [verification, setVerification] = useState<{ url: string; resultat: EtatDepot } | null>(null);
  const depot: EtatDepot =
    etatImmediat ?? (verification?.url === urlPropre ? verification.resultat : { etat: "verification" });

  // Vérification en direct, avec un petit délai pour ne pas appeler GitHub à chaque frappe.
  useEffect(() => {
    if (!aVerifier) return;
    const controleur = new AbortController();
    const minuteur = setTimeout(async () => {
      try {
        const r = await fetch(`/api/github/verifier?url=${encodeURIComponent(urlPropre)}`, { signal: controleur.signal });
        if (!r.ok) throw new Error("http");
        const json = (await r.json()) as { public: boolean; nom?: string; description?: string | null };
        setVerification({
          url: urlPropre,
          resultat: json.public ? { etat: "public", nom: json.nom, description: json.description } : { etat: "prive" },
        });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setVerification({ url: urlPropre, resultat: { etat: "erreur" } });
      }
    }, 600);
    return () => {
      clearTimeout(minuteur);
      controleur.abort();
    };
  }, [urlPropre, aVerifier]);

  return (
    <Card className="p-5">
      <form action={action} className="space-y-5">
        {projet && <input type="hidden" name="id" value={projet.id} />}

        <div>
          <Label htmlFor="titre">Titre du projet</Label>
          <Input id="titre" name="titre" required minLength={3} maxLength={120} defaultValue={projet?.titre} />
        </div>

        <div>
          <Label htmlFor="texte">Présentation</Label>
          <Textarea
            id="texte"
            name="texte"
            required
            maxLength={3000}
            className="min-h-32"
            defaultValue={projet?.texte}
            placeholder="Ce que fait le projet, pourquoi tu l'as construit, ce que tu en retiens."
          />
          <RappelSensible />
        </div>

        <div>
          <Label htmlFor="github_url">Lien GitHub (obligatoire)</Label>
          <Input
            id="github_url"
            name="github_url"
            type="url"
            required
            placeholder="https://github.com/ton-compte/ton-depot"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            aria-describedby="etat-depot"
          />
          <div id="etat-depot" aria-live="polite" className="mt-1 text-xs">
            {depot.etat === "format" && <span className="text-rose-texte">Format attendu : https://github.com/compte/depot</span>}
            {depot.etat === "verification" && (
              <span className="inline-flex items-center gap-1 text-texte-doux">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Vérification du dépôt…
              </span>
            )}
            {depot.etat === "public" && (
              <span className="inline-flex items-center gap-1 text-vert-texte">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Dépôt public trouvé{depot.nom ? ` : ${depot.nom}` : ""}
              </span>
            )}
            {depot.etat === "prive" && (
              <span className="inline-flex items-center gap-1 text-rose-texte">
                <XCircle className="h-3.5 w-3.5" aria-hidden /> Dépôt introuvable ou privé. Rends-le public pour le publier.
              </span>
            )}
            {depot.etat === "erreur" && <span className="text-texte-doux">Vérification impossible pour l&apos;instant ; elle sera refaite à l&apos;envoi.</span>}
          </div>
          <Aide>On n&apos;héberge aucun code : seul le lien est enregistré.</Aide>
        </div>

        <div>
          <Label htmlFor="demo_url">Lien de démo (facultatif, mais mis en avant)</Label>
          <Input id="demo_url" name="demo_url" type="url" placeholder="https://…" defaultValue={projet?.demo_url ?? ""} />
        </div>

        <div>
          <Label htmlFor="stack">Stack</Label>
          <Input id="stack" name="stack" placeholder="React, Node.js, PostgreSQL" defaultValue={projet?.stack.join(", ")} />
          <Aide>Sépare les technologies par des virgules (15 au maximum).</Aide>
        </div>

        <div>
          <Label htmlFor="fait_moi_meme">Ce que j&apos;ai fait moi-même</Label>
          <Textarea id="fait_moi_meme" name="fait_moi_meme" maxLength={1500} defaultValue={projet?.fait_moi_meme ?? ""} />
          <RappelSensible />
        </div>

        <div>
          <Label htmlFor="a_relire">Ce que je veux faire relire</Label>
          <Textarea
            id="a_relire"
            name="a_relire"
            maxLength={1500}
            defaultValue={projet?.a_relire ?? ""}
            placeholder="Ex. : l'architecture de l'API, la gestion des erreurs, les tests."
          />
          <RappelSensible />
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-medium">Comment je l&apos;ai construit</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            {[
              { v: "sans_ia", l: "Sans IA" },
              { v: "avec_ia", l: "Avec l'IA" },
              { v: "les_deux", l: "Les deux" },
            ].map((o) => (
              <label key={o.v} className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="construit_avec"
                  value={o.v}
                  checked={construitAvec === o.v}
                  onChange={() => setConstruitAvec(o.v)}
                  className="accent-violet"
                />
                {o.l}
              </label>
            ))}
          </div>
          <Aide>L&apos;usage de l&apos;IA n&apos;est ni pénalisé ni interdit : le badge est neutre et ne change rien à l&apos;affichage.</Aide>
        </fieldset>

        {construitAvec !== "sans_ia" && (
          <div>
            <Label htmlFor="usage_ia">Comment j&apos;ai utilisé l&apos;IA (facultatif)</Label>
            <Textarea id="usage_ia" name="usage_ia" maxLength={1500} defaultValue={projet?.usage_ia ?? ""} />
            <RappelSensible />
          </div>
        )}

        {onglets.length > 0 && (
          <div>
            <Label htmlFor="onglet_id">Onglet de rangement</Label>
            <Select id="onglet_id" name="onglet_id" defaultValue={projet?.onglet_id ?? ""}>
              <option value="">Tous</option>
              {onglets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nom}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="rounded-lg bg-violet-clair p-3">
          <CaseACocher
            name="resume_active"
            defaultChecked={projet ? projet.resume_active : true}
            libelle="Générer un résumé descriptif de mon dépôt par IA"
            aide="L'IA reçoit uniquement le contenu public du dépôt et ton texte « Ce que j'ai fait moi-même », jamais ton nom, ton e-mail ou ton profil. Elle ne note pas et ne classe pas. Tu peux supprimer le résumé à tout moment."
          />
        </div>

        <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />

        <div className="flex justify-end">
          <Button type="submit" disabled={enCours || depot.etat === "prive" || depot.etat === "format"}>
            {enCours ? "Envoi…" : modification ? "Enregistrer" : "Publier le projet"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
