import { NextResponse } from "next/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { refuserSansOpsSecret } from "@/app/api/ops/_auth";
import { SITE_URL } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Signalements ouverts (workflow n8n « moderation »).
 * Identifiants techniques, type de cible, date et lien uniquement :
 * jamais la raison ni un nom (Discord ne reçoit aucune donnée personnelle).
 */
export async function GET(request: Request) {
  const refus = refuserSansOpsSecret(request);
  if (refus) return refus;

  const admin = creerClientAdmin();
  const { data, error } = await admin
    .from("signalements")
    .select("id, cible_type, cible_id, created_at")
    .eq("statut", "ouvert")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) return NextResponse.json({ erreur: "Lecture impossible." }, { status: 500 });

  const signalements = (data ?? []).map((s) => ({
    id: s.id,
    cible_type: s.cible_type,
    cible_id: s.cible_id,
    cree_le: s.created_at,
    lien: s.cible_type === "projet" ? `${SITE_URL}/p/${s.cible_id}` : null,
    commande: `npm run admin -- traiter-signalement ${s.id}`,
  }));
  return NextResponse.json({ nombre: signalements.length, signalements });
}
