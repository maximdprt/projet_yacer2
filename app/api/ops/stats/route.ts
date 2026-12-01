import { NextResponse } from "next/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { refuserSansOpsSecret } from "@/app/api/ops/_auth";
import { formaterStatsRat, type StatsRat } from "@/lib/taches/stats-quotidiennes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Chiffres du RAT (rapport hebdomadaire n8n). Uniquement des chiffres, plus un texte prêt pour Discord. */
export async function GET(request: Request) {
  const refus = refuserSansOpsSecret(request);
  if (refus) return refus;

  const admin = creerClientAdmin();
  const { data, error } = await admin.rpc("stats_rat");
  if (error) return NextResponse.json({ erreur: "Statistiques indisponibles." }, { status: 500 });

  const stats = data as StatsRat;
  return NextResponse.json({
    stats,
    seuils: { delai_premier_conseil_heures_max: 72, portes_min: 1, taux_vraies_discussions_min: 0.5 },
    message_discord: formaterStatsRat(stats, "📊 Rapport hebdomadaire du RAT"),
  });
}
