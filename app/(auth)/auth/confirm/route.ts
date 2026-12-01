import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { destinationApresConnexion } from "@/lib/redirection-auth";

const TYPES_ACCEPTES: EmailOtpType[] = ["magiclink", "invite", "signup", "email", "recovery", "email_change"];

/**
 * Vérification par jeton haché (?token_hash=…&type=…) : utilisée par les
 * gabarits d'e-mail Supabase en français et par les invitations de pros
 * envoyées par le worker.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (!tokenHash || !type || !TYPES_ACCEPTES.includes(type)) {
    return NextResponse.redirect(`${origin}/connexion?erreur=lien`);
  }

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return NextResponse.redirect(`${origin}/connexion?erreur=lien`);

  const destination = await destinationApresConnexion(supabase, searchParams.get("suite"));
  return NextResponse.redirect(`${origin}${destination}`);
}
