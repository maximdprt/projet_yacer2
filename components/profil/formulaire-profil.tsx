"use client";
import { useActionState, useState } from "react";
import { mettreAJourProfil } from "@/lib/actions/profil";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Aide, CaseACocher, Input, Label, MessageFormulaire, RappelSensible, Select, Textarea } from "@/components/ui/champs";
import { CONTRATS, DOMAINES, LIBELLES_STATUT } from "@/lib/constantes";
import { cn } from "@/lib/utils";
import type { MonProfil, Statut } from "@/lib/types";

const PASTILLES = {
  violet: "bg-violet",
  corail: "bg-corail",
  vert: "bg-vert",
  ambre: "bg-ambre",
  rose: "bg-rose",
} as const;

/** Formulaire d'édition du profil (identité, liens, recherche ou poste). */
export function FormulaireProfil({ moi, entrepriseNom }: { moi: MonProfil; entrepriseNom: string | null }) {
  const [etat, action, enCours] = useActionState(mettreAJourProfil, null);
  const [statut, setStatut] = useState<Statut>(moi.statut);
  const estPro = statut === "en_poste";

  // « En alternance » n'est proposé que s'il a été validé par l'école.
  const statutsPossibles: Statut[] =
    moi.statut === "en_alternance" ? ["en_alternance", "en_recherche", "en_poste"] : ["en_recherche", "en_poste"];

  return (
    <form action={action} className="space-y-4">
      <Card id="identite" className="scroll-mt-20 space-y-4 p-6">
        <h2 className="text-xl font-medium">Identité</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="prenom">Prénom</Label>
            <Input id="prenom" name="prenom" defaultValue={moi.prenom} maxLength={60} required />
          </div>
          <div>
            <Label htmlFor="nom">Nom</Label>
            <Input id="nom" name="nom" defaultValue={moi.nom} maxLength={60} required />
          </div>
          <div>
            <Label htmlFor="pseudo">Pseudo</Label>
            <Input id="pseudo" name="pseudo" defaultValue={moi.pseudo} maxLength={30} required />
            <Aide>Adresse publique : /in/{moi.pseudo}</Aide>
          </div>
          <div>
            <Label htmlFor="ville">Ville</Label>
            <Input id="ville" name="ville" defaultValue={moi.ville ?? ""} maxLength={80} />
          </div>
        </div>
        <div>
          <Label htmlFor="titre">Titre</Label>
          <Input id="titre" name="titre" defaultValue={moi.titre ?? ""} maxLength={120} placeholder="Étudiant en 2e année, passionné de back-end" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="statut">Statut</Label>
            <Select id="statut" name="statut" value={statut} onChange={(e) => setStatut(e.target.value as Statut)}>
              {statutsPossibles.map((s) => (
                <option key={s} value={s}>
                  {LIBELLES_STATUT[s]}
                </option>
              ))}
            </Select>
            <Aide>Le statut « En alternance » est posé par ton école après validation de ta preuve de signature.</Aide>
          </div>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Couleur de la bannière</legend>
            <div className="flex gap-2">
              {(Object.keys(PASTILLES) as (keyof typeof PASTILLES)[]).map((c) => (
                <label key={c} className="cursor-pointer">
                  <input type="radio" name="banniere_couleur" value={c} defaultChecked={moi.banniere_couleur === c} className="peer sr-only" />
                  <span
                    className={cn("block h-8 w-8 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-texte peer-focus-visible:ring-2 peer-focus-visible:ring-violet", PASTILLES[c])}
                    title={c}
                  />
                  <span className="sr-only">{c}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </Card>

      <Card id="a-propos" className="scroll-mt-20 space-y-4 p-6">
        <h2 className="text-xl font-medium">Infos et compétences</h2>
        <span id="competences" className="block scroll-mt-20" aria-hidden />
        <div>
          <Label htmlFor="a_propos">À propos</Label>
          <Textarea id="a_propos" name="a_propos" defaultValue={moi.a_propos ?? ""} maxLength={2000} rows={5} />
          <RappelSensible />
        </div>
        <div>
          <Label htmlFor="competences">Compétences (séparées par des virgules)</Label>
          <Input id="competences" name="competences" defaultValue={moi.competences.join(", ")} placeholder="TypeScript, PostgreSQL, Docker" />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Domaines (5 maximum)</legend>
          <div className="flex flex-wrap gap-3">
            {DOMAINES.map((d) => (
              <CaseACocher key={d.valeur} name="domaines" value={d.valeur} libelle={d.libelle} defaultChecked={moi.domaines.includes(d.valeur)} />
            ))}
          </div>
        </fieldset>
      </Card>

      <Card id="liens" className="scroll-mt-20 space-y-4 p-6">
        <h2 className="text-xl font-medium">Liens</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="github_pseudo">Pseudo GitHub {estPro ? "(facultatif)" : "(obligatoire)"}</Label>
            <Input id="github_pseudo" name="github_pseudo" defaultValue={moi.github_pseudo ?? ""} maxLength={60} />
          </div>
          <div>
            <Label htmlFor="linkedin_url">LinkedIn</Label>
            <Input id="linkedin_url" name="linkedin_url" type="url" defaultValue={moi.linkedin_url ?? ""} placeholder="https://www.linkedin.com/in/…" />
          </div>
          <div>
            <Label htmlFor="portfolio_url">Portfolio</Label>
            <Input id="portfolio_url" name="portfolio_url" type="url" defaultValue={moi.portfolio_url ?? ""} placeholder="https://…" />
          </div>
          <div>
            <Label htmlFor="cv_url">Lien vers ton CV (PDF hébergé par toi)</Label>
            <Input id="cv_url" name="cv_url" type="url" defaultValue={moi.cv_url ?? ""} placeholder="https://…/cv.pdf" />
            <Aide>Visible uniquement par les membres connectés. Nous ne stockons pas ton CV.</Aide>
          </div>
        </div>
      </Card>

      <Card id="recherche" className="scroll-mt-20 space-y-4 p-6">
        {estPro ? (
          <>
            <h2 className="text-xl font-medium">Mon poste</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="poste">Poste</Label>
                <Input id="poste" name="poste" defaultValue={moi.poste ?? ""} maxLength={120} />
              </div>
              <div>
                <Label htmlFor="entreprise">Entreprise</Label>
                <Input id="entreprise" name="entreprise" defaultValue={entrepriseNom ?? ""} maxLength={120} />
              </div>
            </div>
            <CaseACocher name="recrute" defaultChecked={moi.recrute} libelle="Je recrute (alternance, stage, CDI)" aide="Affiche un badge et ouvre l'accès à la page Talents." />
          </>
        ) : (
          <>
            <h2 className="text-xl font-medium">Ce que je recherche</h2>
            <fieldset>
              <legend className="sr-only">Contrats recherchés</legend>
              <div className="flex flex-wrap gap-3">
                {CONTRATS.map((c) => (
                  <CaseACocher key={c.valeur} name="recherche_contrats" value={c.valeur} libelle={c.libelle} defaultChecked={moi.recherche_contrats.includes(c.valeur)} />
                ))}
              </div>
            </fieldset>
            <div className="max-w-xs">
              <Label htmlFor="disponibilite">Disponible à partir du</Label>
              <Input id="disponibilite" name="disponibilite" type="date" defaultValue={moi.disponibilite ?? ""} />
            </div>
          </>
        )}
      </Card>

      <div className="sticky bottom-4 flex items-center justify-end gap-3">
        <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} succes={etat?.ok ? etat.message : null} />
        <Button type="submit" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
}
