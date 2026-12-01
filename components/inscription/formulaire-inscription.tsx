"use client";
import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { terminerInscription } from "@/lib/actions/inscription";
import { Button } from "@/components/ui/button";
import { Aide, CaseACocher, Input, Label, MessageFormulaire } from "@/components/ui/champs";
import { CONTRATS, DOMAINES } from "@/lib/constantes";
import { cn } from "@/lib/utils";

export type PreRemplissage = {
  email: string;
  statut: "en_recherche" | "en_poste";
  prenom: string;
  poste: string;
  entreprise: string;
  domaines: string[];
  invite: boolean;
  codeEcole: string;
  nomEcole: string | null;
};

const ETAPES = ["Ton e-mail", "Qui es-tu ?", "Ce que tu cherches"] as const;

/**
 * Assistant d'inscription en 3 écrans. Tous les champs restent dans le même
 * formulaire (les écrans masqués restent montés) : un seul envoi à la fin,
 * validé côté serveur par Zod.
 */
export function FormulaireInscription({ pre }: { pre: PreRemplissage }) {
  const [etat, action, enCours] = useActionState(terminerInscription, null);
  const [etape, setEtape] = useState(1);
  const [statut, setStatut] = useState(pre.statut);
  const [erreurLocale, setErreurLocale] = useState<string | null>(null);
  const formulaire = useRef<HTMLFormElement>(null);
  const estPro = statut === "en_poste";

  /** Vérification légère avant de passer à l'écran suivant (le serveur revalide tout). */
  function suivant() {
    setErreurLocale(null);
    if (etape === 2 && formulaire.current) {
      const f = new FormData(formulaire.current);
      const manque = (nom: string) => !String(f.get(nom) ?? "").trim();
      if (manque("prenom") || manque("nom")) return setErreurLocale("Indique ton prénom et ton nom.");
      if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(String(f.get("pseudo") ?? "").trim().toLowerCase()))
        return setErreurLocale("Pseudo : 3 à 30 caractères, minuscules, chiffres et tirets.");
      if (!estPro && manque("github_pseudo")) return setErreurLocale("Le pseudo GitHub est obligatoire pour un junior.");
    }
    setEtape((e) => Math.min(3, e + 1));
  }

  return (
    <form ref={formulaire} action={action} className="space-y-6">
      {/* Indicateur d'étapes */}
      <ol className="flex gap-2 text-xs" aria-label="Étapes de l'inscription">
        {ETAPES.map((libelle, i) => (
          <li
            key={libelle}
            aria-current={etape === i + 1 ? "step" : undefined}
            className={cn(
              "flex-1 rounded-full px-3 py-1 text-center",
              etape === i + 1 ? "bg-violet text-white" : etape > i + 1 ? "bg-violet-clair text-violet-texte" : "bg-fond text-texte-doux",
            )}
          >
            {i + 1}. {libelle}
          </li>
        ))}
      </ol>

      {/* Écran 1 : e-mail */}
      <section className={cn("space-y-4", etape !== 1 && "hidden")} aria-hidden={etape !== 1}>
        <h1 className="text-2xl font-medium">Bienvenue !</h1>
        <p className="text-sm text-texte-doux">
          Ton adresse <span className="font-medium text-texte">{pre.email}</span> est confirmée. Encore deux écrans et ton
          profil est prêt.
        </p>
        {pre.invite && (
          <p className="flex items-center gap-2 rounded-lg bg-ambre-clair px-3 py-2 text-sm text-ambre-texte">
            <BadgeCheck className="h-4 w-4" aria-hidden />
            L&apos;équipe t&apos;a invité : ton badge « Pro vérifié » sera posé automatiquement.
          </p>
        )}
        {pre.nomEcole && (
          <p className="rounded-lg bg-vert-clair px-3 py-2 text-sm text-vert-texte">
            Tu rejoins l&apos;espace de ton école : <span className="font-medium">{pre.nomEcole}</span>.
          </p>
        )}
      </section>

      {/* Écran 2 : statut et identité */}
      <section className={cn("space-y-4", etape !== 2 && "hidden")} aria-hidden={etape !== 2}>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Ta situation</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["en_recherche", "Je cherche une alternance", "Je publie mes projets pour les faire relire."],
                ["en_poste", "Je suis en poste", "Je relis des projets et j'ouvre des portes."],
              ] as const
            ).map(([valeur, titre, detail]) => (
              <label
                key={valeur}
                className={cn(
                  "cursor-pointer rounded-[16px] border p-3 text-sm",
                  statut === valeur ? "border-violet bg-violet-clair" : "border-bordure bg-white",
                )}
              >
                <input
                  type="radio"
                  name="statut"
                  value={valeur}
                  checked={statut === valeur}
                  onChange={() => setStatut(valeur)}
                  className="sr-only"
                />
                <span className="block font-medium">{titre}</span>
                <span className="text-xs text-texte-doux">{detail}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="prenom">Prénom</Label>
            <Input id="prenom" name="prenom" defaultValue={pre.prenom} autoComplete="given-name" maxLength={60} />
          </div>
          <div>
            <Label htmlFor="nom">Nom</Label>
            <Input id="nom" name="nom" autoComplete="family-name" maxLength={60} />
          </div>
        </div>
        <div>
          <Label htmlFor="pseudo">Pseudo (adresse de ton profil)</Label>
          <Input id="pseudo" name="pseudo" maxLength={30} placeholder="camille-dev" />
          <Aide>Ton profil public sera visible à l&apos;adresse /in/ton-pseudo.</Aide>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="ville">Ville</Label>
            <Input id="ville" name="ville" maxLength={80} autoComplete="address-level2" />
            <Aide>La ville est la seule localisation demandée.</Aide>
          </div>
          <div>
            <Label htmlFor="github_pseudo">Pseudo GitHub {estPro ? "(facultatif)" : "(obligatoire)"}</Label>
            <Input id="github_pseudo" name="github_pseudo" maxLength={60} placeholder="octocat" />
            <Aide>Ton avatar GitHub sert de photo de profil.</Aide>
          </div>
        </div>
        {!estPro && (
          <div>
            <Label htmlFor="code_ecole">Code de ton école (facultatif)</Label>
            <Input id="code_ecole" name="code_ecole" defaultValue={pre.codeEcole} maxLength={20} className="uppercase" />
            <Aide>Ton école te le donne dans son lien d&apos;invitation.</Aide>
          </div>
        )}
      </section>

      {/* Écran 3 : recherche ou poste, visibilité, règles */}
      <section className={cn("space-y-4", etape !== 3 && "hidden")} aria-hidden={etape !== 3}>
        {estPro ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="poste">Poste</Label>
                <Input id="poste" name="poste" defaultValue={pre.poste} maxLength={120} placeholder="Développeuse back-end" />
              </div>
              <div>
                <Label htmlFor="entreprise">Entreprise</Label>
                <Input id="entreprise" name="entreprise" defaultValue={pre.entreprise} maxLength={120} />
              </div>
            </div>
            <CaseACocher
              name="recrute"
              libelle="Je recrute (alternance, stage, CDI)"
              aide="Affiche un badge et ouvre l'accès à la page Talents."
            />
            <CaseACocher
              name="digest_quotidien"
              libelle="Recevoir chaque soir le résumé des nouveaux projets de mes domaines"
              aide="Un e-mail par jour au maximum, désactivable dans les réglages."
            />
          </>
        ) : (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Je recherche</legend>
              <div className="flex flex-wrap gap-3">
                {CONTRATS.map((c) => (
                  <CaseACocher key={c.valeur} name="recherche_contrats" value={c.valeur} libelle={c.libelle} defaultChecked={c.valeur === "alternance"} />
                ))}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="disponibilite">Disponible à partir du (facultatif)</Label>
              <Input id="disponibilite" name="disponibilite" type="date" />
            </div>
            <CaseACocher
              name="visible_recruteurs"
              libelle="Visible et joignable par les recruteurs"
              aide="Ton profil apparaît dans la page Talents et les membres en poste peuvent t'écrire. Réversible à tout moment."
            />
          </>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Mes domaines (5 maximum)</legend>
          <div className="flex flex-wrap gap-3">
            {DOMAINES.map((d) => (
              <CaseACocher key={d.valeur} name="domaines" value={d.valeur} libelle={d.libelle} defaultChecked={pre.domaines.includes(d.valeur)} />
            ))}
          </div>
        </fieldset>

        <div className="space-y-2 rounded-[16px] border border-bordure bg-fond p-3">
          <CaseACocher
            name="accepte_regles"
            libelle={
              <>
                J&apos;accepte les{" "}
                <Link href="/regles" target="_blank" className="underline">
                  règles de la plateforme
                </Link>
              </>
            }
          />
          <CaseACocher
            name="accepte_confidentialite"
            libelle={
              <>
                J&apos;ai lu la{" "}
                <Link href="/confidentialite" target="_blank" className="underline">
                  politique de confidentialité
                </Link>
              </>
            }
          />
          <Aide>Ton acceptation est horodatée et conservée dans tes consentements.</Aide>
        </div>
      </section>

      <MessageFormulaire erreur={erreurLocale ?? (etat && !etat.ok ? etat.erreur : null)} />

      <div className="flex justify-between gap-2">
        {etape > 1 ? (
          <Button variante="fantome" onClick={() => setEtape((e) => e - 1)}>
            Retour
          </Button>
        ) : (
          <span />
        )}
        {etape < 3 ? (
          <Button onClick={suivant}>Continuer</Button>
        ) : (
          <Button type="submit" disabled={enCours}>
            {enCours ? "Création du profil…" : "Créer mon profil"}
          </Button>
        )}
      </div>
    </form>
  );
}
