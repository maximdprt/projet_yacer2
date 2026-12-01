import { NextResponse } from "next/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { refuserSansOpsSecret } from "@/app/api/ops/_auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Santé du système (appelée chaque jour par le workflow GitHub Actions surveillance.yml,
 * qui échoue en cas de problème, ce qui déclenche l'e-mail automatique de GitHub) :
 * base joignable, file de tâches pas bloquée, pas d'échec non traité depuis plus de 24 h.
 * Ne renvoie que des chiffres. 503 en cas de problème.
 */
export async function GET(request: Request) {
  const refus = refuserSansOpsSecret(request);
  if (refus) return refus;

  try {
    const admin = creerClientAdmin();
    const { data, error } = await admin.rpc("sante_file");
    if (error) throw error;

    const file = data as {
      a_faire_en_retard: number;
      en_cours_bloquees: number;
      echecs_24h: number;
      echecs_anciens_non_traites: number;
      derniere_tache_faite: string | null;
    };
    const problemes: string[] = [];
    if (file.a_faire_en_retard > 0) problemes.push("tâches en retard (worker arrêté ?)");
    if (file.en_cours_bloquees > 0) problemes.push("tâches bloquées en cours");
    if (file.echecs_anciens_non_traites > 0) problemes.push("tâches en échec depuis plus de 24 h");

    return NextResponse.json(
      { ok: problemes.length === 0, base: "joignable", file, problemes, verifie_at: new Date().toISOString() },
      { status: problemes.length === 0 ? 200 : 503 },
    );
  } catch {
    return NextResponse.json({ ok: false, base: "injoignable", problemes: ["base injoignable"] }, { status: 503 });
  }
}
