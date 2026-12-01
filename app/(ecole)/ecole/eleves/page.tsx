import type { Metadata } from "next";
import Link from "next/link";
import { FILTRES_ELEVES, getEspaceEcole, lireFiltreEleves, lireFormation, type EleveEcole } from "@/lib/ecole";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";
import { Avatar } from "@/components/avatar";
import { Verifie, CleReco } from "@/components/badges";
import { OngletsCapsule } from "@/components/onglets-capsule";
import { StatutEleveBadge } from "@/components/ecole/chiffres";
import { FiltreFormation } from "@/components/ecole/filtre-formation";

export const metadata: Metadata = { title: "Élèves" };

/** Tableau des élèves : filtres Tous, En recherche, Alternance trouvée, À accompagner. */
export default async function ElevesEcole({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const espace = await getEspaceEcole();
  if (!espace) return null;
  const { ecole } = espace;
  const params = await searchParams;
  const filtre = lireFiltreEleves(params.filtre);
  const formation = lireFormation(ecole, params.formation);

  const supabase = await creerClientServeur();
  const [{ data }, nomsSecteurs] = await Promise.all([
    supabase.rpc("eleves_ecole", { p_ecole: ecole.id, filtre, p_formation: formation }),
    getNomsSecteurs(),
  ]);
  const eleves = (data as EleveEcole[] | null) ?? [];

  const lien = (valeur: string) => {
    const p = new URLSearchParams();
    if (valeur !== "tous") p.set("filtre", valeur);
    if (formation) p.set("formation", formation);
    const s = p.toString();
    return `/ecole/eleves${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight">Élèves</h1>
          <p className="text-[14px] text-gris-500">
            {eleves.length} élève{eleves.length > 1 ? "s" : ""} · {formation ?? "toutes les formations"}
          </p>
        </div>
        <FiltreFormation formations={ecole.formations} choisie={formation} />
      </div>

      <OngletsCapsule
        onglets={FILTRES_ELEVES.map((f) => ({ href: lien(f.valeur), libelle: f.libelle, actif: f.valeur === filtre }))}
      />
      {filtre === "a_accompagner" && (
        <p className="text-[13.5px] text-gris-600">Élèves qui n&apos;ont reçu aucun message de recruteur depuis 30 jours.</p>
      )}

      {eleves.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-14 text-center">
          <p className="text-[16px] font-semibold">Aucun élève dans cette liste</p>
          <p className="mt-1 text-[14px] text-gris-500">Invitez vos élèves avec votre lien : ils sont rattachés et certifiés automatiquement.</p>
          <Link href="/ecole/inviter" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
            Inviter des élèves
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <caption className="sr-only">Élèves de {ecole.nom}</caption>
            <thead className="border-b border-border text-[12.5px] text-gris-500">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Élève</th>
                <th scope="col" className="px-4 py-3 font-medium">Recommandations</th>
                <th scope="col" className="px-4 py-3 font-medium">Messages de recruteurs</th>
                <th scope="col" className="px-4 py-3 font-medium">Candidatures</th>
                <th scope="col" className="px-4 py-3 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {eleves.map((e) => (
                <tr key={e.id} className="align-middle">
                  <td className="px-4 py-3">
                    <Link href={`/in/${e.pseudo}`} className="flex items-center gap-3 hover:opacity-80">
                      <Avatar profil={e} taille={38} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 font-medium">
                          {e.prenom} {e.nom} {e.eleve_verifie && <Verifie />}
                        </span>
                        <span className="block text-[12.5px] text-gris-500">
                          {[e.secteur ? nomsSecteurs[e.secteur] ?? e.secteur : null, e.commune_nom, e.formation].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <CleReco /> {e.nb_recos.toLocaleString("fr-FR")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {e.msg_recruteurs}
                    <span className="ml-1 text-[12.5px] text-gris-500">({e.msg_recruteurs_30j} sur 30 j)</span>
                  </td>
                  <td className="px-4 py-3">
                    {e.candidatures}
                    {e.entretiens > 0 && <span className="ml-1 text-[12.5px] text-gris-500">· {e.entretiens} entretien{e.entretiens > 1 ? "s" : ""}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatutEleveBadge statut={e.statut} entreprise={e.entreprise_alternance} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
