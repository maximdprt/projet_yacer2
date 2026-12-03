import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { anneeScolaire, getEspaceEcole, lireFormation, type EleveEcole, type StatsEcole } from "@/lib/ecole";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";
import { Avatar } from "@/components/avatar";
import { CarteChiffre } from "@/components/ecole/chiffres";
import { FiltreFormation } from "@/components/ecole/filtre-formation";

export const metadata: Metadata = { title: "Tableau de bord" };

/** Tableau de bord de l'école : la promo, un filtre par formation, l'export CSV et 5 chiffres. */
export default async function TableauDeBordEcole({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [espace, params, nomsSecteurs] = await Promise.all([getEspaceEcole(), searchParams, getNomsSecteurs()]);
  if (!espace) return null; // le gabarit affiche déjà le message d'accès
  const { ecole } = espace;
  const formation = lireFormation(ecole, params.formation);

  const supabase = await creerClientServeur();
  const [stats, aAccompagner] = await Promise.all([
    supabase.rpc("stats_ecole", { p_ecole: ecole.id, p_formation: formation }),
    supabase.rpc("eleves_ecole", { p_ecole: ecole.id, filtre: "a_accompagner", p_formation: formation }),
  ]);
  const s: StatsEcole = (stats.data as StatsEcole[] | null)?.[0] ?? {
    inscrits: 0, verifies: 0, recos: 0, recos_mois: 0, msg_recruteurs: 0,
    candidatures: 0, entretiens: 0, alternances: 0, taux_placement: 0, a_valider: 0,
  };
  const eleves = (aAccompagner.data as EleveEcole[] | null) ?? [];
  const fr = (n: number) => n.toLocaleString("fr-FR");
  const exporter = `/ecole/export${formation ? `?formation=${encodeURIComponent(formation)}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-gris-500">Promo {anneeScolaire()}</p>
          <h1 className="text-[24px] font-semibold tracking-tight">{ecole.nom}</h1>
          <p className="text-[14px] text-gris-600">{formation ?? "Toutes les formations"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FiltreFormation formations={ecole.formations} choisie={formation} />
          {/* Lien simple : le navigateur télécharge le fichier CSV. */}
          <a
            href={exporter}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-noir px-4 text-[13.5px] font-semibold text-white hover:bg-noir/85"
          >
            <Download className="size-4" aria-hidden /> Exporter
          </a>
        </div>
      </div>

      <section aria-label="Chiffres de la promo" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <CarteChiffre
          titre="Élèves vérifiés"
          valeur={
            <>
              {fr(s.verifies)} <span className="text-[18px] font-medium text-gris-400">/ {fr(s.inscrits)}</span>
            </>
          }
          detail="inscrits sur Sezam"
        />
        <CarteChiffre titre="Recommandations reçues" valeur={fr(s.recos)} detail={`+${fr(s.recos_mois)} ce mois-ci`} />
        <CarteChiffre titre="Messages de recruteurs" valeur={fr(s.msg_recruteurs)} detail="reçus par les élèves (nombre seulement)" />
        <CarteChiffre titre="Candidatures envoyées" valeur={fr(s.candidatures)} detail={`dont ${fr(s.entretiens)} en entretien`} />
        <CarteChiffre titre="Alternances trouvées" valeur={fr(s.alternances)} detail={`Taux de placement : ${s.taux_placement} %`} fort />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[16px] font-semibold">À valider</h2>
          <p className="mt-1 text-[13.5px] text-gris-500">Preuves d&apos;alternance et demandes de certification envoyées par les élèves.</p>
          <p className="mt-4 flex items-center gap-3">
            <span className="min-w-[44px] rounded-full bg-accent px-3 py-1 text-center text-[20px] font-semibold text-accent-foreground">
              {s.a_valider}
            </span>
            <span className="text-[14px]">{s.a_valider > 1 ? "éléments attendent" : "élément attend"} votre décision</span>
          </p>
          <Link href="/ecole/a-valider" className="mt-4 inline-flex items-center gap-1 text-[14px] font-medium underline underline-offset-4">
            Ouvrir la liste <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold">À accompagner</h2>
            <span className="text-[13px] text-gris-500">{eleves.length} élève{eleves.length > 1 ? "s" : ""}</span>
          </div>
          <p className="mt-1 text-[13.5px] text-gris-500">Aucun message de recruteur depuis 30 jours.</p>
          {eleves.length === 0 ? (
            <p className="mt-4 text-[14px]">Tous vos élèves ont été contactés récemment. 🎉</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {eleves.slice(0, 5).map((e) => (
                <li key={e.id}>
                  <Link href={`/in/${e.pseudo}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                    <Avatar profil={e} taille={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium">
                        {e.prenom} {e.nom}
                      </span>
                      <span className="block truncate text-[12.5px] text-gris-500">
                        {[e.secteur ? nomsSecteurs[e.secteur] ?? e.secteur : null, e.commune_nom].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="text-[12.5px] text-gris-500">{e.candidatures} candidature{e.candidatures > 1 ? "s" : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {eleves.length > 5 && (
            <Link href="/ecole/eleves?filtre=a_accompagner" className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium underline underline-offset-4">
              Voir les {eleves.length} élèves <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
