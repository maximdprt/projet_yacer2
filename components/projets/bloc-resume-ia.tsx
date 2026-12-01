"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { reactiverResumeIA, retirerResumeIA } from "@/lib/actions/projets";
import { MENTION_RESUME_IA } from "@/lib/config";
import { Badge } from "@/components/ui/badge";
import type { ResumeIA, ResumeStatut } from "@/lib/types";

/**
 * Bloc « Résumé généré par IA, à vérifier » (AI Act, article 50).
 * Pendant le calcul : « Résumé en cours… », puis le résultat arrive en temps réel
 * (abonnement Realtime aux mises à jour de CE projet).
 */
export function BlocResumeIA({
  projetId,
  statutInitial,
  resumeInitial,
  estAuteur,
}: {
  projetId: string;
  statutInitial: ResumeStatut;
  resumeInitial: ResumeIA | null;
  estAuteur: boolean;
}) {
  const [statut, setStatut] = useState<ResumeStatut>(statutInitial);
  const [resume, setResume] = useState<ResumeIA | null>(resumeInitial);
  const [enCours, demarrer] = useTransition();

  useEffect(() => {
    if (statut !== "en_attente") return;
    const supabase = creerClientNavigateur();
    const canal = supabase
      .channel(`projet-${projetId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "projets", filter: `id=eq.${projetId}` },
        (charge) => {
          const n = charge.new as { resume_statut: ResumeStatut; resume_ia: ResumeIA | null };
          setStatut(n.resume_statut);
          setResume(n.resume_ia);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [projetId, statut]);

  if (statut === "desactive") {
    if (!estAuteur) return null;
    return (
      <section className="rounded-[12px] border border-dashed border-bordure bg-white p-4 text-sm text-texte-doux">
        Le résumé IA est désactivé pour ce projet.{" "}
        <button
          type="button"
          className="font-medium text-violet-texte underline"
          disabled={enCours}
          onClick={() =>
            demarrer(async () => {
              const r = await reactiverResumeIA(projetId);
              if (r.ok) setStatut("en_attente");
            })
          }
        >
          Le réactiver
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby={`resume-${projetId}`} className="rounded-[12px] border border-violet/30 bg-violet-clair p-4 text-sm text-violet-texte">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Sparkles className="h-4 w-4" aria-hidden />
        <h2 id={`resume-${projetId}`} className="font-medium">
          {MENTION_RESUME_IA}
        </h2>
        <Link href="/comment-ca-marche#ia" className="text-xs underline">
          Ce que fait l&apos;IA, et ce qu&apos;elle ne fait pas
        </Link>
      </div>

      {statut === "en_attente" && (
        <p className="inline-flex items-center gap-2" aria-live="polite">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Résumé en cours… il arrive en général en moins d&apos;une minute.
        </p>
      )}

      {statut === "indisponible" && (
        <p>
          Résumé indisponible : le dépôt est privé, introuvable, ou le service n&apos;a pas pu répondre. Le projet reste
          lisible normalement.
        </p>
      )}

      {statut === "ok" && resume && (
        <div className="space-y-2 text-texte">
          <p>
            <span className="font-medium text-violet-texte">Ce que fait le projet : </span>
            {resume.quoi}
          </p>
          {resume.stack.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-medium text-violet-texte">Stack : </span>
              {resume.stack.map((t) => (
                <Badge key={t} couleur="gris" className="bg-white">
                  {t}
                </Badge>
              ))}
            </div>
          )}
          <p>
            <span className="font-medium text-violet-texte">Fait par l&apos;étudiant : </span>
            {resume.fait_par_l_etudiant}
          </p>
          {resume.questions.length > 0 && (
            <div>
              <p className="font-medium text-violet-texte">Questions qu&apos;un relecteur pourrait poser :</p>
              <ol className="ml-5 list-decimal">
                {resume.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {estAuteur && (
        <button
          type="button"
          className="mt-3 text-xs underline"
          disabled={enCours}
          onClick={() =>
            demarrer(async () => {
              const r = await retirerResumeIA(projetId);
              if (r.ok) {
                setStatut("desactive");
                setResume(null);
              }
            })
          }
        >
          Supprimer le résumé
        </button>
      )}
    </section>
  );
}
