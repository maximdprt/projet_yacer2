import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, MapPin, Pencil, Plus } from "lucide-react";
import { getEspaceEntreprise } from "@/lib/entreprise";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";
import { LIBELLE_CONTRAT, LIBELLE_MODE, ilYA } from "@/lib/format";
import { PastilleStatutOffre, TitreEspace } from "@/components/entreprise/pastilles-entreprise";
import { ActionsOffre } from "@/components/entreprise/boutons-entreprise";
import type { Contrat, ModeTravail } from "@/lib/types";

export const metadata: Metadata = { title: "Mes offres" };

type LigneOffre = {
  id: string;
  titre: string;
  type: Contrat;
  secteur: string | null;
  commune_nom: string | null;
  mode: ModeTravail;
  statut: "ouverte" | "pause" | "close";
  created_at: string;
  candidatures: { statut: string }[];
};

/** Mes offres : créer, modifier, mettre en pause ou clôturer (section 7.1). */
export default async function PageMesOffres() {
  const espace = await getEspaceEntreprise();
  if (!espace) return null;
  const supabase = await creerClientServeur();
  const [{ data }, noms] = await Promise.all([
    supabase
      .from("offres")
      .select("id, titre, type, secteur, commune_nom, mode, statut, created_at, candidatures(statut)")
      .eq("entreprise_id", espace.entreprise.id)
      .order("created_at", { ascending: false }),
    getNomsSecteurs(),
  ]);
  const offres = (data as unknown as LigneOffre[]) ?? [];
  const ordre = { ouverte: 0, pause: 1, close: 2 };
  offres.sort((a, b) => ordre[a.statut] - ordre[b.statut]);

  return (
    <>
      <TitreEspace
        titre="Mes offres"
        description={`${offres.filter((o) => o.statut === "ouverte").length} offre(s) ouverte(s) chez ${espace.entreprise.nom}`}
        actions={
          <Link href="/entreprise/offres/nouvelle" className="flex h-10 items-center gap-1.5 rounded-full bg-noir px-4 text-[14px] font-semibold text-white hover:bg-noir/85">
            <Plus className="size-4" aria-hidden /> Publier une offre
          </Link>
        }
      />

      {offres.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-14 text-center">
          <p className="text-[16px] font-semibold">Aucune offre pour l&apos;instant</p>
          <p className="mt-1 text-[14px] text-gris-500">Publiez votre première offre : elle apparaîtra dans « Opportunités » des étudiants du secteur.</p>
          <Link href="/entreprise/offres/nouvelle" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
            Publier une offre
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {offres.map((o) => {
            const nouvelles = o.candidatures.filter((c) => c.statut === "envoyee").length;
            return (
              <li key={o.id} className="rounded-2xl border border-border bg-white p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <PastilleStatutOffre statut={o.statut} />
                      <span className="text-[12px] text-gris-500">Publiée il y a {ilYA(o.created_at)}</span>
                    </div>
                    <h2 className="mt-2 text-[16px] font-semibold">{o.titre}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-gris-500">
                      <span>{LIBELLE_CONTRAT[o.type]}</span>
                      {o.secteur && <span>· {noms[o.secteur] ?? o.secteur}</span>}
                      <span className="inline-flex items-center gap-1">
                        · <MapPin className="size-3.5" aria-hidden /> {o.commune_nom ?? "France"} · {LIBELLE_MODE[o.mode]}
                      </span>
                    </p>
                  </div>
                  <Link
                    href={`/entreprise/candidatures?offre=${o.id}`}
                    className="flex h-10 items-center gap-2 rounded-full border border-border px-4 text-[14px] font-medium hover:border-noir"
                  >
                    <Inbox className="size-4" aria-hidden />
                    {o.candidatures.length} candidature{o.candidatures.length > 1 ? "s" : ""}
                    {nouvelles > 0 && (
                      <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold leading-5 text-accent-foreground">{nouvelles} nouvelle{nouvelles > 1 ? "s" : ""}</span>
                    )}
                  </Link>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Link href={`/entreprise/offres/${o.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-white px-3.5 text-[13px] font-medium hover:border-noir">
                    <Pencil className="size-4" aria-hidden /> Modifier
                  </Link>
                  <ActionsOffre id={o.id} statut={o.statut} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
