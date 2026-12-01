import { NextResponse, type NextRequest } from "next/server";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { COOKIE_CODE_ECOLE } from "@/lib/validation/profil";

/**
 * Lien d'invitation de la promo : /rejoindre/<code>.
 * (Gestionnaire de route et non page : seule une route peut poser un cookie.)
 *  - membre déjà inscrit : rattachement immédiat à l'école (rpc rejoindre_ecole) ;
 *  - sinon : le code est gardé 7 jours dans un cookie et repris à l'inscription.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const codePropre = code.trim().toUpperCase().slice(0, 20);
  const origin = request.nextUrl.origin;

  const supabase = await creerClientServeur();
  const { data: auth } = await supabase.auth.getUser();

  if (auth.user) {
    const { data: profil } = await supabase.from("profils").select("pseudo").eq("id", auth.user.id).maybeSingle();
    if (profil) {
      const { error } = await supabase.rpc("rejoindre_ecole", { p_code: codePropre });
      return NextResponse.redirect(`${origin}/in/${profil.pseudo}?ecole=${error ? "erreur" : "ok"}`);
    }
  }

  const reponse = NextResponse.redirect(
    `${origin}${auth.user ? "/inscription" : "/connexion?suite=" + encodeURIComponent("/inscription?profil=junior")}`,
  );
  reponse.cookies.set(COOKIE_CODE_ECOLE, codePropre, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return reponse;
}
