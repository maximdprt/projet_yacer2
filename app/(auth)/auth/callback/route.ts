import { NextResponse, type NextRequest } from "next/server";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { destinationApresConnexion } from "@/lib/redirection-auth";

/**
 * Retour du lien magique (flux PKCE) : échange le code contre une session,
 * puis redirige vers l'inscription ou la page demandée.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  if (!code) return NextResponse.redirect(`${origin}/connexion?erreur=lien`);

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/connexion?erreur=lien`);

  const destination = await destinationApresConnexion(supabase, searchParams.get("suite"));
  return NextResponse.redirect(`${origin}${destination}`);
}
