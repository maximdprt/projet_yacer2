import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { COMPTES_DEMO, CONNEXION_ACTIVE } from "@/lib/demo";

// Pages accessibles sans être connecté quand la connexion est activée (le reste renvoie vers /connexion).
const PAGES_PUBLIQUES = ["/", "/connexion", "/inscription", "/rejoindre", "/regles", "/confidentialite", "/comment-ca-marche", "/regarder", "/e", "/ecoles"];
// Pages de connexion : inutiles tant que l'entrée est directe.
const PAGES_CONNEXION = ["/", "/connexion", "/inscription"];

/**
 * Proxy (nouveau nom du middleware dans Next.js 16) : rafraîchit la session Supabase.
 *  - Entrée directe (par défaut) : un visiteur sans session est connecté par le serveur au
 *    compte de démo de Léa, puis arrive sur l'Accueil. Aucun écran de connexion.
 *  - Connexion activée (NEXT_PUBLIC_CONNEXION_ACTIVE=1) : les pages de l'app renvoient vers /connexion.
 */
export async function proxy(request: NextRequest) {
  let reponse = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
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
  });

  const chemin = request.nextUrl.pathname;
  // getClaims() vérifie le jeton sur place (clés publiques en cache) : pas d'aller-retour vers Supabase Auth à chaque page.
  const { data } = await supabase.auth.getClaims();
  const connecte = !!data?.claims;

  if (!CONNEXION_ACTIVE) {
    if (!connecte) {
      const motDePasse = process.env.DEMO_MOT_DE_PASSE;
      const resultat = motDePasse
        ? await supabase.auth.signInWithPassword({ email: COMPTES_DEMO.etudiant.email, password: motDePasse })
        : null;
      if (!resultat?.data.user) {
        // Démo mal configurée : page d'explication plutôt qu'une erreur.
        if (chemin === "/demo-indisponible") return reponse;
        return NextResponse.redirect(new URL("/demo-indisponible", request.url));
      }
    }
    if (PAGES_CONNEXION.includes(chemin)) {
      return redirigerAvecCookies(request, reponse, "/accueil");
    }
    return reponse;
  }

  const publique = PAGES_PUBLIQUES.some((p) => chemin === p || (p !== "/" && chemin.startsWith(p + "/")));
  if (!connecte && !publique) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = `?suite=${encodeURIComponent(chemin + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  if (connecte && (chemin === "/" || chemin === "/connexion" || chemin === "/inscription")) {
    return redirigerAvecCookies(request, reponse, "/accueil");
  }
  return reponse;
}

/** Redirection qui garde les cookies de session posés pendant ce passage dans le proxy. */
function redirigerAvecCookies(request: NextRequest, reponse: NextResponse, chemin: string) {
  const redirection = NextResponse.redirect(new URL(chemin, request.url));
  reponse.cookies.getAll().forEach((c) => redirection.cookies.set(c));
  return redirection;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icone|apple-icon|icon|manifest.webmanifest|robots.txt|sitemap.xml|demo/|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|pdf)$).*)",
  ],
};
