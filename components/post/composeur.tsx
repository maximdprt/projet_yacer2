"use client";

import { useActionState, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, FolderOpen, GitBranch, Layers, ListChecks, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Input, Label, MessageFormulaire, RappelSensible, Select, Textarea } from "@/components/ui/champs";
import { useToast } from "@/components/ui/toast";
import { CarteGithub } from "@/components/post/carte-github";
import { TagsStack } from "@/components/post/tags";
import { modifierProjet, publierProjet } from "@/lib/actions/projets";
import { cn, versListe } from "@/lib/utils";
import type { MonProfil, Onglet, Projet, ResultatAction } from "@/lib/types";

const REGEX_GITHUB = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/;

type Panneau = "demo" | "stack" | "onglet" | "details";

/**
 * Composeur « Commencer un post » (comme LinkedIn) : un champ arrondi qui ouvre
 * une fenêtre modale avec les boutons « Lien GitHub », « Démo », « Stack », « Onglet ».
 * Sert aussi à MODIFIER un post (prop `projet`). S'ouvre avec ?composer=1.
 * GitHub = un lien : seul le format est vérifié (aucun appel à GitHub).
 */
export function Composeur({
  moi,
  onglets,
  projet,
  ouvertAuDepart = false,
  libelleDeclencheur,
}: {
  moi: MonProfil;
  onglets: Onglet[];
  projet?: Projet;
  ouvertAuDepart?: boolean;
  libelleDeclencheur?: string;
}) {
  const modification = !!projet;
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  const [etat, action, enCours] = useActionState<ResultatAction<string> | null, FormData>(
    modification ? modifierProjet : publierProjet,
    null,
  );
  const [github, setGithub] = useState(projet?.github_url ?? "");
  const [stack, setStack] = useState((projet?.stack ?? []).join(", "));
  const [panneaux, setPanneaux] = useState<Set<Panneau>>(
    () => new Set<Panneau>(projet ? ["details", ...(projet.demo_url ? (["demo"] as Panneau[]) : [])] : ["details"]),
  );
  const toast = useToast();
  const router = useRouter();
  const chemin = usePathname();

  const githubPropre = github.trim().replace(/\.git$/, "").replace(/\/$/, "");
  const githubValide = REGEX_GITHUB.test(githubPropre);

  const fermer = () => {
    setOuvert(false);
    // Retire ?composer=1 / ?modifier=1 de l'adresse.
    if (typeof window !== "undefined" && window.location.search) router.replace(chemin, { scroll: false });
  };

  // Après un envoi réussi : fermeture (ajustée pendant le rendu, comme le recommande React),
  // puis toast et page du post (effets externes).
  const [etatTraite, setEtatTraite] = useState<ResultatAction<string> | null>(null);
  if (etat?.ok && etat !== etatTraite) {
    setEtatTraite(etat);
    setOuvert(false);
  }
  useEffect(() => {
    if (!etatTraite?.ok) return;
    toast(etatTraite.message ?? "C'est fait.");
    if (etatTraite.donnees) router.push(`/projet/${etatTraite.donnees}`);
    else router.refresh();
  }, [etatTraite, toast, router]);

  // Échap ferme la fenêtre.
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    document.addEventListener("keydown", touche);
    return () => document.removeEventListener("keydown", touche);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);

  const basculer = (p: Panneau) =>
    setPanneaux((avant) => {
      const s = new Set(avant);
      if (s.has(p)) s.delete(p);
      else s.add(p);
      return s;
    });

  return (
    <>
      {modification ? (
        <Button variante="secondaire" taille="sm" onClick={() => setOuvert(true)}>
          {libelleDeclencheur ?? "Modifier le post"}
        </Button>
      ) : (
        <div className="flex items-center gap-3">
          <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} statut={moi.statut} />
          <button
            type="button"
            onClick={() => setOuvert(true)}
            className="h-12 flex-1 rounded-full border border-[#8c8c8c] px-4 text-left text-sm font-medium text-texte-doux hover:bg-fond"
          >
            {libelleDeclencheur ?? "Commencer un post"}
          </button>
        </div>
      )}

      <AnimatePresence>
        {ouvert && (
          <motion.div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-0 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(e) => e.target === e.currentTarget && fermer()}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="titre-composeur"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="flex max-h-full w-full max-w-[744px] flex-col overflow-hidden bg-white sm:max-h-[90vh] sm:rounded-[16px]"
            >
              {/* En-tête de la fenêtre */}
              <div className="flex items-center gap-3 border-b border-bordure px-5 py-3">
                <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} statut={moi.statut} />
                <div className="min-w-0 flex-1">
                  <h2 id="titre-composeur" className="text-base font-medium">
                    {moi.prenom} {moi.nom}
                  </h2>
                  <p className="text-xs text-texte-doux">{modification ? "Modifier le post" : "Publier un projet · visible par tous"}</p>
                </div>
                <button type="button" onClick={fermer} aria-label="Fermer" className="rounded-full p-2 text-texte-doux hover:bg-fond">
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>

              <form action={action} className="flex min-h-0 flex-1 flex-col">
                {projet && <input type="hidden" name="id" value={projet.id} />}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
                  <div>
                    <Label htmlFor="titre" className="sr-only">Titre du projet</Label>
                    <Input
                      id="titre"
                      name="titre"
                      required
                      minLength={3}
                      maxLength={120}
                      defaultValue={projet?.titre}
                      placeholder="Titre du projet"
                      className="border-0 px-0 text-lg font-medium shadow-none focus-visible:border-0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="texte" className="sr-only">Présentation</Label>
                    <Textarea
                      id="texte"
                      name="texte"
                      required
                      maxLength={3000}
                      defaultValue={projet?.texte}
                      placeholder="De quoi veux-tu parler ? Présente ton projet, ce qu'il fait, ce que tu as appris…"
                      className="min-h-32 border-0 px-0 text-base shadow-none focus-visible:border-0"
                    />
                    <RappelSensible />
                  </div>

                  {/* Lien GitHub : obligatoire */}
                  <div>
                    <Label htmlFor="github_url">Lien GitHub (obligatoire)</Label>
                    <Input
                      id="github_url"
                      name="github_url"
                      type="url"
                      required
                      value={github}
                      onChange={(e) => setGithub(e.target.value)}
                      placeholder="https://github.com/ton-compte/ton-depot"
                      className="font-mono"
                      aria-describedby="aide-github"
                      aria-invalid={github.length > 0 && !githubValide}
                    />
                    <p id="aide-github" className={cn("mt-1 text-xs", github && !githubValide ? "text-rose-texte" : "text-texte-doux")}>
                      {github && !githubValide
                        ? "Format attendu : https://github.com/compte/depot"
                        : "On affiche seulement un lien vers ton dépôt : rien n'est copié ni stocké."}
                    </p>
                    {githubValide && (
                      <div className="mt-2">
                        <CarteGithub url={githubPropre} compacte />
                      </div>
                    )}
                  </div>

                  {panneaux.has("demo") && (
                    <div>
                      <Label htmlFor="demo_url">Lien de démo</Label>
                      <Input id="demo_url" name="demo_url" type="url" defaultValue={projet?.demo_url ?? ""} placeholder="https://…" />
                    </div>
                  )}
                  {!panneaux.has("demo") && <input type="hidden" name="demo_url" value={projet?.demo_url ?? ""} />}

                  <div className={panneaux.has("stack") ? "" : "hidden"}>
                    <Label htmlFor="stack">Stack (séparée par des virgules)</Label>
                    <Input
                      id="stack"
                      name="stack"
                      value={stack}
                      onChange={(e) => setStack(e.target.value)}
                      placeholder="Next.js, PostgreSQL, Docker"
                      className="font-mono"
                    />
                    <TagsStack stack={versListe(stack)} className="mt-2" />
                  </div>

                  <div className={panneaux.has("onglet") ? "" : "hidden"}>
                    <Label htmlFor="onglet_id">Onglet de rangement sur ton profil</Label>
                    <Select id="onglet_id" name="onglet_id" defaultValue={projet?.onglet_id ?? ""}>
                      <option value="">Tous</option>
                      {onglets.map((o) => (
                        <option key={o.id} value={o.id}>{o.nom}</option>
                      ))}
                    </Select>
                    {onglets.length === 0 && (
                      <p className="mt-1 text-xs text-texte-doux">Crée tes onglets depuis « Modifier mon profil ».</p>
                    )}
                  </div>

                  <div className={cn("space-y-4 rounded-[12px] bg-fond p-4", panneaux.has("details") ? "" : "hidden")}>
                    <div>
                      <Label htmlFor="fait_moi_meme">Ce que j&apos;ai fait moi-même</Label>
                      <Textarea id="fait_moi_meme" name="fait_moi_meme" maxLength={1500} defaultValue={projet?.fait_moi_meme ?? ""} className="min-h-20 bg-white" />
                      <RappelSensible />
                    </div>
                    <div>
                      <Label htmlFor="a_relire">Ce que je veux faire relire</Label>
                      <Textarea id="a_relire" name="a_relire" maxLength={1500} defaultValue={projet?.a_relire ?? ""} className="min-h-20 bg-white" />
                      <RappelSensible />
                    </div>
                    <fieldset>
                      <legend className="mb-1 text-sm font-medium">Comment je l&apos;ai construit</legend>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { v: "sans_ia", l: "Sans IA" },
                          { v: "avec_ia", l: "Avec l'IA" },
                          { v: "les_deux", l: "Les deux" },
                        ].map((o) => (
                          <label key={o.v} className="cursor-pointer">
                            <input
                              type="radio"
                              name="construit_avec"
                              value={o.v}
                              defaultChecked={(projet?.construit_avec ?? "sans_ia") === o.v}
                              className="peer sr-only"
                            />
                            <span className="inline-block rounded-full border border-bordure bg-white px-3 py-1 font-mono text-xs peer-checked:border-violet peer-checked:bg-violet-clair peer-checked:text-violet-texte peer-focus-visible:ring-2 peer-focus-visible:ring-violet">
                              {o.l}
                            </span>
                          </label>
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-texte-doux">Badge neutre : l&apos;usage de l&apos;IA n&apos;est jamais pénalisé.</p>
                    </fieldset>
                  </div>

                  <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
                </div>

                {/* Barre d'outils façon LinkedIn */}
                <div className="flex flex-wrap items-center gap-1 border-t border-bordure px-4 py-3">
                  <OutilComposeur icone={<GitBranch className="h-4 w-4" aria-hidden />} libelle="Lien GitHub" actif onClick={() => document.getElementById("github_url")?.focus()} />
                  <OutilComposeur icone={<ExternalLink className="h-4 w-4" aria-hidden />} libelle="Démo" actif={panneaux.has("demo")} onClick={() => basculer("demo")} />
                  <OutilComposeur icone={<Layers className="h-4 w-4" aria-hidden />} libelle="Stack" actif={panneaux.has("stack")} onClick={() => basculer("stack")} />
                  <OutilComposeur icone={<FolderOpen className="h-4 w-4" aria-hidden />} libelle="Onglet" actif={panneaux.has("onglet")} onClick={() => basculer("onglet")} />
                  <OutilComposeur icone={<ListChecks className="h-4 w-4" aria-hidden />} libelle="Détails" actif={panneaux.has("details")} onClick={() => basculer("details")} />
                  <Button type="submit" className="ml-auto" disabled={enCours || !githubValide}>
                    {enCours ? "Envoi…" : modification ? "Enregistrer" : "Publier"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function OutilComposeur({
  icone,
  libelle,
  actif,
  onClick,
}: {
  icone: React.ReactNode;
  libelle: string;
  actif: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium",
        actif ? "bg-violet-clair text-violet-texte" : "text-texte-doux hover:bg-fond",
      )}
    >
      {icone}
      {libelle}
    </button>
  );
}
