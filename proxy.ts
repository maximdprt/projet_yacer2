import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Pages qui exigent une connexion (groupe (app) et espace école).
const PREFIXES_PROTEGES = [
  "/fil", "/reseau", "/profil", "/talents", "/messagerie",
  "/notifications", "/reglages", "/demandes", "/ecole", "/recherche",
];

/**
 * Proxy (anciennement « middleware » avant Next.js 16) :
 * rafraîchit la session Supabase à chaque requête et redirige vers /connexion
 * si une page protégée est demandée sans être connecté.
 */
export async function proxy(request: NextRequest) {
  let reponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(aEcrire, entetes) {
          aEcrire.forEach(({ name, value }) => request.cookies.set(name, value));
          reponse = NextResponse.next({ request });
          aEcrire.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
          Object.entries(entetes ?? {}).forEach(([cle, valeur]) => reponse.headers.set(cle, valeur));
        },
      },
    },
  );

  // Important : getUser() valide le jeton auprès de Supabase (ne pas utiliser getSession ici).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const chemin = request.nextUrl.pathname;
  if (!user && PREFIXES_PROTEGES.some((p) => chemin === p || chemin.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.searchParams.set("suite", chemin);
    return NextResponse.redirect(url);
  }

  return reponse;
}

export const config = {
  // Exclut les fichiers statiques, les images et les routes API (qui gèrent leur propre accès).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
