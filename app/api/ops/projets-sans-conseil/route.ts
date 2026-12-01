import { NextResponse } from "next/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { refuserSansOpsSecret } from "@/app/api/ops/_auth";
import { SITE_URL } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Projets sans conseil depuis 48 h (workflow n8n « relance-equipe »), avec les
 * pros vérifiés des mêmes domaines à relancer. Identifiants techniques
 * seulement (pas de noms) : l'équipe retrouve les personnes dans l'app ou avec
 * scripts/admin.ts.
 */
export async function GET(request: Request) {
  const refus = refuserSansOpsSecret(request);
  if (refus) return refus;

  const admin = creerClientAdmin();
  const limite = new Date(Date.now() - 48 * 3600 * 1000).toISOString();

  const [{ data: projets, error: errProjets }, { data: pros, error: errPros }] = await Promise.all([
    admin
      .from("projets")
      .select("id, created_at, auteur:profils!projets_auteur_id_fkey(domaines)")
      .eq("demo", false)
      .is("premier_conseil_at", null)
      .lte("created_at", limite)
      .order("created_at", { ascending: true })
      .limit(100),
    admin.from("profils").select("id, domaines").eq("pro_verifie", true).eq("statut", "en_poste").eq("demo", false),
  ]);
  if (errProjets || errPros) return NextResponse.json({ erreur: "Lecture impossible." }, { status: 500 });

  const resultat = (projets ?? []).map((p) => {
    const auteur = (Array.isArray(p.auteur) ? p.auteur[0] : p.auteur) as { domaines: string[] } | null;
    const domaines = auteur?.domaines ?? [];
    const prosDuDomaine = (pros ?? []).filter((pro) => (pro.domaines as string[]).some((d) => domaines.includes(d)));
    return {
      id: p.id,
      lien: `${SITE_URL}/p/${p.id}`,
      publie_le: p.created_at,
      domaines,
      nb_pros_a_relancer: prosDuDomaine.length,
      pros_ids: prosDuDomaine.map((pro) => pro.id),
    };
  });

  return NextResponse.json({ nombre: resultat.length, projets: resultat });
}
