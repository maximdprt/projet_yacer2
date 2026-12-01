"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarCheck, FileText, MessageCircle, Pause, Play, Trash2, X } from "lucide-react";
import { ouvrirConversation } from "@/lib/actions/messagerie";
import { lienCvPrive } from "@/lib/actions/profil";
import {
  changerStatutCandidature,
  changerStatutOffre,
  marquerCandidatVu,
  proposerEntretien,
  retirerRecruteur,
} from "@/lib/actions/entreprise";
import { LIBELLE_STATUT_RECRUTEUR } from "@/lib/format";
import type { StatutCandidature } from "@/lib/types";
import { cn } from "@/lib/utils";

const bouton = "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors disabled:opacity-50";
const secondaire = `${bouton} border border-border bg-white hover:border-noir`;

/** Ouvre la conversation avec un membre (tout le monde peut écrire à tout le monde). */
export function BoutonMessage({ membreId, compact = false }: { membreId: string; compact?: boolean }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      aria-label={compact ? "Message" : undefined}
      onClick={() =>
        demarrer(async () => {
          const r = await ouvrirConversation(membreId);
          if (!r.ok) return void toast.error(r.erreur);
          router.push(`/messages/${r.donnees!.id}`);
        })
      }
      className={cn(secondaire, compact && "w-9 px-0")}
    >
      <MessageCircle className="size-4" aria-hidden />
      {!compact && "Message"}
    </button>
  );
}

/** Mettre en pause, rouvrir ou clôturer une offre (la clôture demande une confirmation). */
export function ActionsOffre({ id, statut }: { id: string; statut: "ouverte" | "pause" | "close" }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [confirmer, setConfirmer] = useState(false);
  const changer = (nouveau: "ouverte" | "pause" | "close") =>
    demarrer(async () => {
      const r = await changerStatutOffre(id, nouveau);
      if (!r.ok) return void toast.error(r.erreur);
      toast.success(r.message);
      router.refresh();
    });
  if (statut === "close") {
    return (
      <button type="button" disabled={enCours} onClick={() => changer("ouverte")} className={secondaire}>
        <Play className="size-4" aria-hidden /> Rouvrir
      </button>
    );
  }
  return (
    <>
      <button type="button" disabled={enCours} onClick={() => changer(statut === "pause" ? "ouverte" : "pause")} className={secondaire}>
        {statut === "pause" ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
        {statut === "pause" ? "Reprendre" : "Mettre en pause"}
      </button>
      <button
        type="button"
        disabled={enCours}
        onClick={() => (confirmer ? changer("close") : setConfirmer(true))}
        onBlur={() => setConfirmer(false)}
        className={cn(secondaire, confirmer && "border-noir bg-noir text-white hover:border-noir")}
      >
        <X className="size-4" aria-hidden /> {confirmer ? "Confirmer la clôture" : "Clôturer"}
      </button>
    </>
  );
}

/** Sélecteur d'offre (change l'adresse : ?offre=…). */
export function SelecteurOffre({ offres, actuelle }: { offres: { id: string; titre: string; statut: string }[]; actuelle: string }) {
  const router = useRouter();
  return (
    <label className="flex min-w-0 items-center gap-2 text-[13px] text-gris-500">
      <span className="shrink-0">Offre</span>
      <select
        value={actuelle}
        onChange={(e) => router.push(`/entreprise/candidatures?offre=${e.target.value}`)}
        className="h-10 min-w-0 max-w-[420px] flex-1 rounded-full border border-border bg-white px-4 text-[14px] font-medium text-noir outline-none focus:border-noir"
      >
        {offres.map((o) => (
          <option key={o.id} value={o.id}>
            {o.titre}
            {o.statut === "pause" ? " (en pause)" : o.statut === "close" ? " (clôturée)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

const STATUTS_CHOIX: StatutCandidature[] = ["vue", "discussion", "entretien", "retenue", "non_retenue"];

/**
 * Panneau du candidat : marque ses candidatures comme « vues » à l'ouverture, puis
 * « Proposer un entretien », « Refuser », le choix du statut et le CV.
 */
export function ActionsCandidat({
  candidatureId,
  membreId,
  statut,
  cvUrl,
}: {
  candidatureId: string;
  membreId: string;
  statut: StatutCandidature;
  cvUrl: string | null;
}) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [statutActuel, setStatutActuel] = useState(statut);

  useEffect(() => {
    // Ouvrir le candidat = l'entreprise a vu sa candidature.
    if (statut === "envoyee") void marquerCandidatVu(membreId).then(() => router.refresh());
  }, [membreId, statut, router]);

  const changer = (nouveau: StatutCandidature) =>
    demarrer(async () => {
      const ancien = statutActuel;
      setStatutActuel(nouveau);
      const r = await changerStatutCandidature(candidatureId, nouveau);
      if (!r.ok) {
        setStatutActuel(ancien);
        return void toast.error(r.erreur);
      }
      toast.success(r.message);
      router.refresh();
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {cvUrl ? (
          <a href={cvUrl} target="_blank" rel="noopener noreferrer" className={secondaire}>
            <FileText className="size-4" aria-hidden /> CV
          </a>
        ) : (
          <button
            type="button"
            className={secondaire}
            onClick={async () => {
              const r = await lienCvPrive(membreId);
              if (!r.ok) return void toast.error("Ce candidat n'a pas déposé de CV.");
              window.open(r.donnees!.url, "_blank", "noopener,noreferrer");
            }}
          >
            <FileText className="size-4" aria-hidden /> CV (PDF)
          </button>
        )}
        <BoutonMessage membreId={membreId} />
      </div>
      <label className="flex items-center gap-2 text-[13px] text-gris-500">
        Statut
        <select
          value={statutActuel === "envoyee" ? "vue" : statutActuel}
          disabled={enCours}
          onChange={(e) => changer(e.target.value as StatutCandidature)}
          className="h-10 flex-1 rounded-full border border-border bg-white px-4 text-[14px] font-medium text-noir outline-none focus:border-noir"
        >
          {STATUTS_CHOIX.map((s) => (
            <option key={s} value={s}>
              {LIBELLE_STATUT_RECRUTEUR[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={enCours || statutActuel === "entretien"}
          onClick={() =>
            demarrer(async () => {
              const r = await proposerEntretien(candidatureId);
              if (!r.ok) return void toast.error(r.erreur);
              setStatutActuel("entretien");
              toast.success(r.message);
              router.refresh();
            })
          }
          className={`${bouton} h-11 bg-noir font-semibold text-white hover:bg-noir/85`}
        >
          <CalendarCheck className="size-4" aria-hidden /> Proposer un entretien
        </button>
        <button
          type="button"
          disabled={enCours || statutActuel === "non_retenue"}
          onClick={() => changer("non_retenue")}
          className={`${secondaire} h-11 font-semibold`}
        >
          Refuser
        </button>
      </div>
      <p className="text-[12px] text-gris-400">Le candidat est prévenu de chaque changement de statut.</p>
    </div>
  );
}

/** Retirer un recruteur de l'entreprise. */
export function BoutonRetirerRecruteur({ profilId, nom }: { profilId: string; nom: string }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [confirmer, setConfirmer] = useState(false);
  return (
    <button
      type="button"
      disabled={enCours}
      aria-label={confirmer ? `Confirmer le retrait de ${nom}` : `Retirer ${nom}`}
      onBlur={() => setConfirmer(false)}
      onClick={() => {
        if (!confirmer) return setConfirmer(true);
        demarrer(async () => {
          const r = await retirerRecruteur(profilId);
          if (!r.ok) return void toast.error(r.erreur);
          toast.success(r.message);
          router.refresh();
        });
      }}
      className={cn(secondaire, confirmer && "border-noir bg-noir text-white hover:border-noir")}
    >
      <Trash2 className="size-4" aria-hidden /> {confirmer ? "Confirmer" : "Retirer"}
    </button>
  );
}
