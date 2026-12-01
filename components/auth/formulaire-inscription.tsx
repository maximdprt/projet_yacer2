"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Briefcase, GraduationCap, School } from "lucide-react";
import { sInscrire } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TypeCompte = "membre" | "entreprise_admin" | "ecole_admin";

const CHOIX: { type: TypeCompte; titre: string; detail: string; icone: typeof GraduationCap }[] = [
  { type: "membre", titre: "Je suis étudiant ou en poste", detail: "Je publie mes projets, je suis des gens, je postule.", icone: GraduationCap },
  { type: "entreprise_admin", titre: "Je recrute pour une entreprise", detail: "Je publie des offres et je traite les candidatures.", icone: Briefcase },
  { type: "ecole_admin", titre: "Je gère une école", detail: "Je certifie mes élèves et je suis leur insertion.", icone: School },
];

/**
 * Inscription en deux écrans : 1) le type de compte, 2) les informations.
 * Un code d'invitation d'école (lien /rejoindre/<code>) rattache et certifie l'élève.
 */
export function FormulaireInscription({
  ecoles,
  secteurs,
  codeEcole,
  nomEcole,
}: {
  ecoles: { id: string; nom: string; ville: string | null }[];
  secteurs: { code: string; nom: string }[];
  codeEcole?: string;
  nomEcole?: string;
}) {
  const [type, setType] = useState<TypeCompte | null>(codeEcole ? "membre" : null);
  const [statut, setStatut] = useState<"etudiant" | "pro">("etudiant");
  const [choisis, setChoisis] = useState<string[]>([]);
  const [etat, action, enCours] = useActionState(sInscrire, null);

  if (!type) {
    return (
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-noir">Créer un compte</h1>
        <p className="mt-1 text-[14px] text-gris-600">Gratuit pour les candidats, toujours.</p>
        <div className="mt-6 space-y-3">
          {CHOIX.map(({ type: t, titre, detail, icone: Icone }) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className="flex w-full items-center gap-4 rounded-xl border border-border bg-white p-4 text-left transition-colors hover:border-noir"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gris-100">
                <Icone className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-noir">{titre}</span>
                <span className="block text-[13px] text-gris-500">{detail}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-[14px] text-gris-600">
          Déjà inscrit ?{" "}
          <Link href="/connexion" className="font-semibold text-noir underline underline-offset-4">
            Se connecter
          </Link>
        </p>
      </div>
    );
  }

  const basculer = (code: string) =>
    setChoisis((c) => (c.includes(code) ? c.filter((x) => x !== code) : c.length < 3 ? [...c, code] : c));

  return (
    <form action={action} className="space-y-4">
      {!codeEcole && (
        <button type="button" onClick={() => setType(null)} className="-ml-2 flex min-h-11 items-center gap-1 px-2 text-[14px] text-gris-600 hover:text-noir">
          <ArrowLeft className="size-4" aria-hidden /> Retour
        </button>
      )}
      <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-noir">{CHOIX.find((c) => c.type === type)?.titre}</h1>
      {codeEcole && (
        <p className="rounded-xl border border-border bg-gris-50 p-3 text-[14px] text-gris-600">
          Invitation de <strong className="text-noir">{nomEcole}</strong> : ton compte sera rattaché à l&apos;école et certifié
          automatiquement.
        </p>
      )}
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="statut" value={statut} />
      <input type="hidden" name="secteurs" value={choisis.join(",")} />
      {codeEcole && <input type="hidden" name="ecole_code" value={codeEcole} />}

      <div className="grid grid-cols-2 gap-3">
        <Input name="prenom" placeholder="Prénom" aria-label="Prénom" autoComplete="given-name" required />
        <Input name="nom" placeholder="Nom" aria-label="Nom" autoComplete="family-name" required />
      </div>
      <Input name="email" type="email" placeholder="E-mail" aria-label="E-mail" autoComplete="email" required />
      <Input name="mot_de_passe" type="password" placeholder="Mot de passe (8 caractères minimum)" aria-label="Mot de passe" autoComplete="new-password" minLength={8} required />

      {type !== "membre" && (
        <Input
          name="organisation"
          placeholder={type === "entreprise_admin" ? "Nom de l'entreprise" : "Nom de l'école"}
          aria-label={type === "entreprise_admin" ? "Nom de l'entreprise" : "Nom de l'école"}
          required
        />
      )}

      {type === "membre" && (
        <>
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-gris-600">Je suis</legend>
            <div className="flex gap-2">
              {(["etudiant", "pro"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={statut === s}
                  onClick={() => setStatut(s)}
                  className={cn("min-h-11 flex-1 rounded-full border text-[14px] font-medium", statut === s ? "border-noir bg-noir text-white" : "border-border bg-white")}
                >
                  {s === "etudiant" ? "Étudiant" : "En poste"}
                </button>
              ))}
            </div>
          </fieldset>
          {!codeEcole && statut === "etudiant" && (
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium text-gris-600">Mon école (facultatif, elle confirmera)</span>
              <select name="ecole_id" className="h-11 w-full rounded-xl border border-input bg-white px-3 text-[14px]">
                <option value="">Aucune ou pas dans la liste</option>
                {ecoles.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom}
                    {e.ville ? ` — ${e.ville}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {statut === "etudiant" && (
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium text-gris-600">Je cherche</span>
              <select name="contrat" className="h-11 w-full rounded-xl border border-input bg-white px-3 text-[14px]">
                <option value="alternance">Une alternance</option>
                <option value="stage">Un stage</option>
                <option value="cdi">Un CDI</option>
                <option value="">Rien pour l&apos;instant</option>
              </select>
            </label>
          )}
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-gris-600">Mes secteurs (3 maximum)</legend>
            <div className="flex flex-wrap gap-2">
              {secteurs.map((s) => (
                <button
                  key={s.code}
                  type="button"
                  aria-pressed={choisis.includes(s.code)}
                  onClick={() => basculer(s.code)}
                  className={cn(
                    "min-h-9 rounded-full border px-3 text-[13px]",
                    choisis.includes(s.code) ? "border-noir bg-noir text-white" : "border-border bg-white text-gris-600",
                  )}
                >
                  {s.nom}
                </button>
              ))}
            </div>
          </fieldset>
        </>
      )}

      <label className="flex items-start gap-3 text-[13px] text-gris-600">
        <input type="checkbox" name="consentement" required className="mt-0.5 size-5 accent-[#0a0a0a]" />
        <span>
          J&apos;accepte les <Link href="/regles" className="underline">règles</Link> et la{" "}
          <Link href="/confidentialite" className="underline">politique de confidentialité</Link>. Mon accord est enregistré
          avec sa date.
        </span>
      </label>

      {etat && !etat.ok && (
        <p role="alert" className="text-[13px] text-destructive">
          {etat.erreur}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={enCours}>
        {enCours ? "Création…" : "Créer mon compte"}
      </Button>
    </form>
  );
}
