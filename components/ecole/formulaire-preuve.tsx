"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Aide, Input, Label, MessageFormulaire, Select } from "@/components/ui/champs";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { deposerPreuve } from "@/lib/actions/ecole";

const TAILLE_MAX = 5 * 1024 * 1024; // 5 Mo, comme la limite du bucket

type Eleve = { id: string; prenom: string; nom: string };

/**
 * Dépôt d'une preuve de signature par l'administrateur de l'école :
 * 1. le PDF part directement du navigateur vers le bucket privé « preuves »
 *    (chemin <ecole_id>/<etudiant_id>/<uuid>.pdf, autorisé par la politique du bucket) ;
 * 2. une action serveur enregistre la ligne dans `preuves`.
 */
export function FormulairePreuve({ ecoleId, eleves }: { ecoleId: string; eleves: Eleve[] }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    setSucces(null);
    const donnees = new FormData(e.currentTarget);
    const etudiantId = String(donnees.get("etudiant_id") ?? "");
    const entrepriseNom = String(donnees.get("entreprise_nom") ?? "");
    const dateDebut = String(donnees.get("date_debut") ?? "");
    const fichier = donnees.get("fichier");

    if (!etudiantId) return setErreur("Choisis un élève.");
    if (!(fichier instanceof File) || fichier.size === 0) return setErreur("Ajoute le PDF du contrat ou de l'attestation.");
    if (fichier.type !== "application/pdf") return setErreur("Seuls les fichiers PDF sont acceptés.");
    if (fichier.size > TAILLE_MAX) return setErreur("Le fichier dépasse 5 Mo.");

    demarrer(async () => {
      const chemin = `${ecoleId}/${etudiantId}/${crypto.randomUUID()}.pdf`;
      const supabase = creerClientNavigateur();
      const { error } = await supabase.storage
        .from("preuves")
        .upload(chemin, fichier, { contentType: "application/pdf", upsert: false });
      if (error) {
        setErreur("L'envoi du fichier a échoué. Réessaie.");
        return;
      }
      const r = await deposerPreuve({ etudiantId, entrepriseNom, dateDebut, fichierChemin: chemin });
      if (r.ok) {
        setSucces(r.message ?? "Preuve déposée.");
        formRef.current?.reset();
        router.refresh();
      } else {
        setErreur(r.erreur);
      }
    });
  }

  return (
    <form ref={formRef} onSubmit={soumettre} className="grid gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="etudiant_id">Élève</Label>
        <Select id="etudiant_id" name="etudiant_id" required defaultValue="">
          <option value="" disabled>
            Choisir un élève
          </option>
          {eleves.map((e) => (
            <option key={e.id} value={e.id}>
              {e.prenom} {e.nom}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="entreprise_nom">Entreprise</Label>
        <Input id="entreprise_nom" name="entreprise_nom" required maxLength={120} placeholder="Nom de l'entreprise" />
      </div>
      <div>
        <Label htmlFor="date_debut">Date de début</Label>
        <Input id="date_debut" name="date_debut" type="date" required />
      </div>
      <div>
        <Label htmlFor="fichier">Contrat ou attestation (PDF, 5 Mo max)</Label>
        <Input id="fichier" name="fichier" type="file" accept="application/pdf" required className="py-1.5" />
      </div>
      <div className="sm:col-span-2">
        <Aide>Seul fichier stocké par la plateforme, supprimé automatiquement 12 mois après la validation.</Aide>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <MessageFormulaire erreur={erreur} succes={succes} />
        <Button type="submit" disabled={enCours || eleves.length === 0}>
          <Upload className="h-4 w-4" aria-hidden />
          {enCours ? "Envoi…" : "Déposer la preuve"}
        </Button>
      </div>
    </form>
  );
}
