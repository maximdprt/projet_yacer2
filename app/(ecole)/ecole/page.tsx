import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getEcoleAdministree } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SITE_URL } from "@/lib/config";
import { LIBELLES_STATUT } from "@/lib/constantes";
import { dateRelative } from "@/lib/utils";
import { Card, CardTitre } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BoutonCopier } from "@/components/ecole/bouton-copier";
import { NavEcole } from "@/components/ecole/nav-ecole";
import type { Statut } from "@/lib/types";

export const metadata: Metadata = { title: "Espace école" };

type Stats = {
  eleves_inscrits: number;
  portes_ouvertes: number;
  alternances_signees: number;
  taux_placement: number;
};

type Eleve = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  statut: Statut;
  nb_portes: number;
  nb_projets: number;
  derniere_activite_at: string;
};

/** Tableau de bord de l'école : 4 chiffres, lien d'invitation, élèves. */
export default async function PageEcole() {
  const ecoleId = await getEcoleAdministree();
  if (!ecoleId) redirect("/fil");
  const supabase = await creerClientServeur();

  const [{ data: ecole }, { data: stats }, { data: code }, { data: eleves }] = await Promise.all([
    supabase.from("ecoles").select("id, nom, ville").eq("id", ecoleId).maybeSingle(),
    supabase.rpc("stats_ecole", { p_ecole: ecoleId }),
    supabase.rpc("code_invitation_ecole", { e: ecoleId }),
    supabase.rpc("eleves_ecole", { p_ecole: ecoleId }),
  ]);

  const s = (stats ?? { eleves_inscrits: 0, portes_ouvertes: 0, alternances_signees: 0, taux_placement: 0 }) as Stats;
  const lienInvitation = code ? `${SITE_URL}/rejoindre/${code as string}` : null;
  const liste = (eleves ?? []) as Eleve[];

  const chiffres = [
    { libelle: "Élèves inscrits", valeur: String(s.eleves_inscrits) },
    { libelle: "Portes ouvertes", valeur: String(s.portes_ouvertes) },
    { libelle: "Alternances signées", valeur: String(s.alternances_signees) },
    { libelle: "Taux de placement", valeur: `${s.taux_placement} %` },
  ];

  return (
    <div>
      <NavEcole actif="tableau" nomEcole={(ecole?.nom as string | undefined) ?? "Mon école"} />

      {/* Les 4 chiffres, calculés par la base (stats_ecole), jamais déclarés. */}
      <section aria-label="Chiffres clés" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {chiffres.map((c) => (
          <Card key={c.libelle} className="p-4">
            <p className="text-sm text-texte-doux">{c.libelle}</p>
            <p className="mt-1 text-3xl font-medium text-violet-texte">{c.valeur}</p>
          </Card>
        ))}
      </section>
      <p className="mt-2 text-xs text-texte-doux">
        Taux de placement = alternances signées validées par l&apos;école ÷ élèves inscrits.
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Élèves */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-bordure px-4 py-3">
            <CardTitre>Élèves ({liste.length})</CardTitre>
            <Link href="/ecole/preuves" className="text-sm text-violet-texte hover:underline">
              Déposer une preuve de signature
            </Link>
          </div>
          {liste.length === 0 ? (
            <p className="px-4 py-6 text-sm text-texte-doux">
              Aucun élève rattaché pour l&apos;instant. Partage le lien d&apos;invitation de la promo.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-fond text-xs text-texte-doux">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-medium">Élève</th>
                    <th scope="col" className="px-4 py-2 font-medium">Statut</th>
                    <th scope="col" className="px-4 py-2 font-medium">Projets</th>
                    <th scope="col" className="px-4 py-2 font-medium">Portes</th>
                    <th scope="col" className="px-4 py-2 font-medium">Dernière activité</th>
                  </tr>
                </thead>
                <tbody>
                  {liste.map((e) => (
                    <tr key={e.id} className="border-t border-bordure">
                      <td className="px-4 py-2">
                        <Link href={`/in/${e.pseudo}`} className="hover:underline">
                          {e.prenom} {e.nom}
                        </Link>
                      </td>
                      <td className="px-4 py-2">
                        <Badge couleur={e.statut === "en_alternance" ? "vert" : "violet"}>{LIBELLES_STATUT[e.statut]}</Badge>
                      </td>
                      <td className="px-4 py-2">{e.nb_projets}</td>
                      <td className="px-4 py-2">{e.nb_portes}</td>
                      <td className="px-4 py-2 text-texte-doux">{dateRelative(e.derniere_activite_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          {/* Invitation de la promo */}
          <Card className="p-4">
            <CardTitre>Inviter la promo</CardTitre>
            <p className="mt-1 text-sm text-texte-doux">
              Envoie ce lien à tes élèves : ils rejoignent l&apos;école à l&apos;inscription. Garde-le pour ta promo.
            </p>
            {lienInvitation ? (
              <>
                <p className="mt-3 break-all rounded-lg bg-fond px-3 py-2 font-mono text-xs">{lienInvitation}</p>
                <div className="mt-3">
                  <BoutonCopier texte={lienInvitation} libelle="Inviter la promo" />
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-rose-texte">Lien indisponible.</p>
            )}
          </Card>

          {/* Classement : hors V1 */}
          <Card className="p-4 opacity-60" aria-disabled>
            <CardTitre className="flex items-center gap-2">
              <Lock className="h-4 w-4" aria-hidden /> Classement : plus tard
            </CardTitre>
            <p className="mt-1 text-sm text-texte-doux">Le classement des écoles viendra après la V1.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
