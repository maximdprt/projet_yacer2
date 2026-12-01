import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getEcoleAdministree } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { dateCourte } from "@/lib/utils";
import { Card, CardTitre } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NavEcole } from "@/components/ecole/nav-ecole";
import { FormulairePreuve } from "@/components/ecole/formulaire-preuve";
import { ActionsPreuve } from "@/components/ecole/actions-preuve";
import type { Preuve } from "@/lib/types";

export const metadata: Metadata = { title: "Preuves de signature" };

const LIBELLES = {
  a_valider: { texte: "À valider", couleur: "ambre" },
  validee: { texte: "Validée", couleur: "vert" },
  refusee: { texte: "Refusée", couleur: "rose" },
} as const;

/** Preuves de signature : dépôt d'un PDF, validation (élève → « en alternance »), refus. */
export default async function PagePreuves() {
  const ecoleId = await getEcoleAdministree();
  if (!ecoleId) redirect("/fil");
  const supabase = await creerClientServeur();

  const [{ data: ecole }, { data: eleves }, { data: preuves }] = await Promise.all([
    supabase.from("ecoles").select("nom").eq("id", ecoleId).maybeSingle(),
    supabase.rpc("eleves_ecole", { p_ecole: ecoleId }),
    supabase
      .from("preuves")
      .select("*")
      .eq("ecole_id", ecoleId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const listeEleves = ((eleves ?? []) as { id: string; prenom: string; nom: string; statut: string }[]).filter(
    (e) => e.statut === "en_recherche",
  );
  const nomParId = new Map(
    ((eleves ?? []) as { id: string; prenom: string; nom: string }[]).map((e) => [e.id, `${e.prenom} ${e.nom}`]),
  );
  const liste = (preuves ?? []) as Preuve[];

  return (
    <div>
      <NavEcole actif="preuves" nomEcole={(ecole?.nom as string | undefined) ?? "Mon école"} />

      <Card className="p-4">
        <CardTitre>Déposer une preuve</CardTitre>
        <p className="mb-4 mt-1 text-sm text-texte-doux">
          Contrat d&apos;apprentissage signé ou attestation de l&apos;entreprise. La validation passe l&apos;élève au statut
          « En alternance » : un élève ne peut jamais se déclarer placé lui-même.
        </p>
        <FormulairePreuve ecoleId={ecoleId} eleves={listeEleves} />
      </Card>

      <Card className="mt-4 overflow-hidden">
        <h2 className="border-b border-bordure px-4 py-3 text-base font-medium">Preuves ({liste.length})</h2>
        {liste.length === 0 ? (
          <p className="px-4 py-6 text-sm text-texte-doux">Aucune preuve déposée pour l&apos;instant.</p>
        ) : (
          <ul>
            {liste.map((p) => {
              const libelle = LIBELLES[p.statut];
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 border-b border-bordure px-4 py-3 last:border-b-0">
                  <div className="min-w-[220px] flex-1">
                    <p className="text-sm font-medium">{nomParId.get(p.etudiant_id) ?? "Élève"}</p>
                    <p className="text-xs text-texte-doux">
                      {p.entreprise_nom} · début le {dateCourte(p.date_debut)} · déposée le {dateCourte(p.created_at)}
                      {p.valide_at && ` · décision le ${dateCourte(p.valide_at)}`}
                    </p>
                    {p.statut === "validee" && (
                      <p className="text-xs text-texte-doux">
                        Annonce dans le fil : {p.annonce_acceptee ? "acceptée par l'élève" : "non acceptée"}
                      </p>
                    )}
                  </div>
                  <Badge couleur={libelle.couleur}>{libelle.texte}</Badge>
                  <ActionsPreuve preuveId={p.id} aValider={p.statut === "a_valider"} aFichier={Boolean(p.fichier_chemin)} />
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
