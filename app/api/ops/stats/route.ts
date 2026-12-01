import { NextResponse } from "next/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { refuserSansOpsSecret } from "@/app/api/ops/_auth";
import { SEUILS_RAT, type StatsRat } from "@/lib/taches/stats-quotidiennes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Chiffres du RAT (stats_rat) et seuils de référence. Uniquement des chiffres, aucune donnée personnelle. */
export async function GET(request: Request) {
  const refus = refuserSansOpsSecret(request);
  if (refus) return refus;

  const admin = creerClientAdmin();
  const { data, error } = await admin.rpc("stats_rat");
  if (error) return NextResponse.json({ erreur: "Statistiques indisponibles." }, { status: 500 });

  const stats = data as StatsRat;
  return NextResponse.json({ stats, seuils: SEUILS_RAT });
}
