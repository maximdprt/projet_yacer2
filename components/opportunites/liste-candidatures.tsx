"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { Avatar } from "@/components/avatar";
import { LIBELLE_CONTRAT, LIBELLE_MODE, LIBELLE_STATUT_CANDIDATURE, ilYA } from "@/lib/format";
import type { StatutCandidature } from "@/lib/types";
import type { MaCandidature } from "@/components/opportunites/types";
import { cn } from "@/lib/utils";

// Retenue = signal important (orange, texte noir) ; entretien en noir ; le reste en gris.
const STYLE_STATUT: Record<StatutCandidature, string> = {
  envoyee: "border border-border bg-white text-gris-600",
  vue: "border border-border bg-gris-100 text-noir",
  discussion: "border border-noir bg-white text-noir",
  entretien: "bg-noir text-white",
  retenue: "bg-accent text-accent-foreground",
  non_retenue: "bg-gris-100 text-gris-500",
};

/**
 * Onglet Candidatures : mes candidatures et leur statut (Envoyée, Vue, En discussion, Entretien,
 * Retenue, Non retenue), mis à jour en temps réel quand le recruteur change le statut.
 */
export function ListeCandidatures({ moiId, initiales }: { moiId: string; initiales: MaCandidature[] }) {
  const [liste, setListe] = useState(initiales);

  useEffect(() => {
    const supabase = creerClientNavigateur();
    let canal: ReturnType<typeof supabase.channel> | null = null;
    let annule = false;
    void (async () => {
      // Le canal doit porter le jeton du membre, sinon la RLS ne laisse passer aucun événement.
      const { data } = await supabase.auth.getSession();
      if (annule) return;
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      canal = supabase
        .channel(`candidatures-${moiId}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "candidatures", filter: `membre_id=eq.${moiId}` },
          (charge) => {
            const nouvelle = charge.new as { id: string; statut: StatutCandidature; maj_at: string };
            setListe((l) => l.map((c) => (c.id === nouvelle.id ? { ...c, statut: nouvelle.statut, maj_at: nouvelle.maj_at } : c)));
          },
        )
        .subscribe();
    })();
    return () => {
      annule = true;
      if (canal) void supabase.removeChannel(canal);
    };
  }, [moiId]);

  if (liste.length === 0) {
    return (
      <div className="bg-white px-6 py-14 text-center md:rounded-xl md:border md:border-border">
        <Briefcase className="mx-auto size-8 text-gris-400" aria-hidden />
        <p className="mt-3 text-[16px] font-semibold">Aucune candidature pour l&apos;instant</p>
        <p className="mt-1 text-[14px] text-gris-500">Les offres « Faites pour moi » sont classées selon ton profil.</p>
        <Link href="/opportunites" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
          Voir les offres
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border bg-white md:rounded-xl md:border md:border-border">
      {liste.map((c) => {
        const o = c.offre;
        return (
          <li key={c.id} className="flex items-start gap-3 p-4">
            {o?.entreprise ? (
              <Avatar profil={{ id: o.id, nom: o.entreprise.nom, logo_url: o.entreprise.logo_url }} taille={44} carre />
            ) : (
              <span className="size-11 rounded-[10px] bg-gris-100" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-snug">{o?.titre ?? "Offre retirée"}</p>
              <p className="truncate text-[13px] text-gris-500">
                {[o?.entreprise?.nom, o?.commune_nom, o ? LIBELLE_MODE[o.mode] : null, o ? LIBELLE_CONTRAT[o.type] : null].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-1 text-[12px] text-gris-500">
                Envoyée · {ilYA(c.created_at)}
                {c.maj_at !== c.created_at && ` · mise à jour · ${ilYA(c.maj_at)}`}
              </p>
            </div>
            <span aria-live="polite" className={cn("shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold", STYLE_STATUT[c.statut])}>
              {LIBELLE_STATUT_CANDIDATURE[c.statut]}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
