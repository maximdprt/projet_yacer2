"use client";
import { useActionState } from "react";
import { mettreAJourEmails, mettreAJourVisibilite, supprimerCompte } from "@/lib/actions/reglages";
import { Button } from "@/components/ui/button";
import { CaseACocher, Input, Label, MessageFormulaire } from "@/components/ui/champs";
import type { MonProfil } from "@/lib/types";

/** Visibilité du profil (choisie et réversible). */
export function FormulaireVisibilite({ moi }: { moi: MonProfil }) {
  const [etat, action, enCours] = useActionState(mettreAJourVisibilite, null);
  const junior = moi.statut !== "en_poste";
  return (
    <form action={action} className="space-y-3">
      {junior && (
        <CaseACocher
          name="visible_recruteurs"
          defaultChecked={moi.visible_recruteurs}
          libelle="Visible et joignable par les recruteurs"
          aide="Ton profil apparaît dans la page Talents, et les membres en poste peuvent t'écrire en premier."
        />
      )}
      <CaseACocher
        name="profil_masque"
        defaultChecked={moi.profil_masque}
        libelle="Profil masqué"
        aide="Ton profil et tes projets disparaissent du fil, de la recherche et de la page Talents. Toi seul les vois encore."
      />
      <CaseACocher
        name="afficher_en_ligne"
        defaultChecked={moi.afficher_en_ligne !== false}
        libelle="Afficher mon statut en ligne"
        aide="Les membres avec qui tu discutes voient un point vert quand tu es en ligne. Désactivé, personne ne voit ta présence."
      />
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} succes={etat?.ok ? etat.message : null} />
      <Button type="submit" taille="sm" disabled={enCours}>
        Enregistrer
      </Button>
    </form>
  );
}

const TYPES_EMAILS = [
  ["conseil", "Un nouveau conseil sur un de mes projets"],
  ["reponse", "Une réponse à mon commentaire"],
  ["porte", "Une recommandation, une demande de transmission ou un échange"],
  ["message", "Un message non lu, quand je ne suis pas en ligne (au plus un par conversation et par heure)"],
  ["preuve", "La validation de ma preuve de signature par mon école"],
] as const;

/** Préférences d'e-mails. Les notifications restent toujours visibles dans l'app. */
export function FormulaireEmails({ moi }: { moi: MonProfil }) {
  const [etat, action, enCours] = useActionState(mettreAJourEmails, null);
  return (
    <form action={action} className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">M&apos;envoyer un e-mail pour :</legend>
        {TYPES_EMAILS.map(([cle, libelle]) => (
          <CaseACocher key={cle} name={cle} defaultChecked={moi.prefs_emails?.[cle] !== false} libelle={libelle} />
        ))}
      </fieldset>
      {moi.statut === "en_poste" && (
        <CaseACocher
          name="digest_quotidien"
          defaultChecked={moi.digest_quotidien}
          libelle="Résumé quotidien des nouveaux projets de mes domaines"
          aide="Un e-mail par jour au maximum, vers 18 h."
        />
      )}
      <p className="text-xs text-texte-doux">
        L&apos;e-mail de prévenance avant suppression d&apos;un compte inactif depuis 2 ans est toujours envoyé (obligation de conservation).
      </p>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} succes={etat?.ok ? etat.message : null} />
      <Button type="submit" taille="sm" disabled={enCours}>
        Enregistrer
      </Button>
    </form>
  );
}

/** Suppression définitive du compte, avec confirmation tapée. */
export function FormulaireSuppression() {
  const [etat, action, enCours] = useActionState(supprimerCompte, null);
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm">
        La suppression efface définitivement ton profil, tes projets, tes commentaires, tes messages, tes consentements et tes
        preuves. Elle est irréversible. Pense à exporter tes données avant.
      </p>
      <div className="max-w-xs">
        <Label htmlFor="confirmation">Tape SUPPRIMER pour confirmer</Label>
        <Input id="confirmation" name="confirmation" autoComplete="off" />
      </div>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
      <Button type="submit" variante="danger" taille="sm" disabled={enCours}>
        {enCours ? "Suppression…" : "Supprimer mon compte"}
      </Button>
    </form>
  );
}
