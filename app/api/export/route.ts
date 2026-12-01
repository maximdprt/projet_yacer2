import { NextResponse } from "next/server";
import { creerClientServeur } from "@/lib/supabase/serveur";

/**
 * Export JSON de MES données (droit d'accès et de portabilité, règle 7).
 * La fonction SQL exporter_mes_donnees() ne lit que les données du membre connecté.
 */
export async function GET() {
  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ erreur: "Connexion requise." }, { status: 401 });

  const { data, error } = await supabase.rpc("exporter_mes_donnees");
  if (error) return NextResponse.json({ erreur: "Export impossible pour le moment." }, { status: 500 });

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mes-donnees.json"',
      "Cache-Control": "no-store",
    },
  });
}
