import { NextResponse } from "next/server";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { verifierDepotPublic } from "@/lib/github";
import { analyserUrlGithub } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Vérification en direct, depuis le formulaire de publication, que le dépôt
 * GitHub est public. Réservée aux membres connectés (protège le quota GitHub).
 */
export async function GET(request: Request) {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ erreur: "Connexion requise." }, { status: 401 });

  const url = new URL(request.url).searchParams.get("url") ?? "";
  if (!analyserUrlGithub(url)) {
    return NextResponse.json({ public: false, erreur: "Lien GitHub invalide (https://github.com/<compte>/<depot>)." }, { status: 400 });
  }

  try {
    return NextResponse.json(await verifierDepotPublic(url));
  } catch {
    return NextResponse.json({ public: false, erreur: "GitHub ne répond pas, réessaie dans un instant." }, { status: 502 });
  }
}
