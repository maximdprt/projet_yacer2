import Link from "next/link";
import { Bell, Briefcase, Home, MessageSquare, Search, Users } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getEcoleAdministree } from "@/lib/auth";
import { Avatar } from "@/components/avatar";
import { Cloche } from "@/components/notifications/cloche";
import { deconnexion } from "@/lib/actions/session";
import type { MonProfil } from "@/lib/types";

/**
 * Barre du haut : « [Nom] », recherche, Fil, Talents (si en poste), Messages,
 * Notifications, Moi. Rendue côté serveur.
 */
export async function BarreHaut({ moi }: { moi: MonProfil | null }) {
  let nonLues = 0;
  let ecoleId: string | null = null;
  if (moi) {
    const supabase = await creerClientServeur();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("profil_id", moi.id)
      .eq("lu", false);
    nonLues = count ?? 0;
    ecoleId = await getEcoleAdministree();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-bordure bg-white">
      <nav aria-label="Navigation principale" className="mx-auto flex h-14 max-w-[1128px] items-center gap-3 px-4">
        <Link href={moi ? "/fil" : "/"} className="shrink-0 rounded-md bg-violet px-2 py-1 text-sm font-medium text-white">
          {APP_NAME}
        </Link>

        {moi && (
          <form action="/recherche" method="get" role="search" className="relative hidden max-w-[280px] flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-texte-doux" aria-hidden />
            <label htmlFor="recherche-globale" className="sr-only">Rechercher</label>
            <input
              id="recherche-globale"
              name="q"
              type="search"
              placeholder="Rechercher un membre, un projet, une techno"
              className="h-9 w-full rounded-md bg-violet-clair/60 pl-9 pr-3 text-sm placeholder:text-texte-doux focus-visible:bg-white"
            />
          </form>
        )}

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {moi ? (
            <>
              <LienNav href="/fil" libelle="Fil" icone={<Home className="h-5 w-5" aria-hidden />} />
              {moi.statut === "en_poste" && (
                <LienNav href="/talents" libelle="Talents" icone={<Users className="h-5 w-5" aria-hidden />} />
              )}
              <LienNav href="/messages" libelle="Messages" icone={<MessageSquare className="h-5 w-5" aria-hidden />} />
              <Cloche profilId={moi.id} nonLues={nonLues} />
              {ecoleId && (
                <LienNav href="/ecole" libelle="École" icone={<Briefcase className="h-5 w-5" aria-hidden />} />
              )}
              <details className="relative">
                <summary className="flex cursor-pointer list-none flex-col items-center px-2 text-xs text-texte-doux hover:text-texte">
                  <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} taille="sm" className="h-6 w-6" />
                  <span className="hidden sm:block">Moi</span>
                </summary>
                <div className="absolute right-0 mt-2 w-56 rounded-[12px] border border-bordure bg-white p-2 text-sm shadow-sm">
                  <Link href={`/u/${moi.pseudo}`} className="block rounded-md px-3 py-2 hover:bg-fond">Voir mon profil</Link>
                  <Link href="/demandes" className="block rounded-md px-3 py-2 hover:bg-fond">Mes demandes</Link>
                  <Link href="/publier" className="block rounded-md px-3 py-2 hover:bg-fond">Publier un projet</Link>
                  <Link href="/reglages" className="block rounded-md px-3 py-2 hover:bg-fond">Réglages</Link>
                  <form action={deconnexion}>
                    <button type="submit" className="block w-full rounded-md px-3 py-2 text-left hover:bg-fond">
                      Se déconnecter
                    </button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/comment-ca-marche" className="hidden px-3 text-sm text-texte-doux hover:text-texte sm:block">
                Comment ça marche
              </Link>
              <Link href="/connexion" className="rounded-full border border-violet px-4 py-1.5 text-sm font-medium text-violet-texte hover:bg-violet-clair">
                Se connecter
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

function LienNav({ href, libelle, icone }: { href: string; libelle: string; icone: React.ReactNode }) {
  return (
    <Link href={href} className="flex flex-col items-center px-2 text-xs text-texte-doux hover:text-texte">
      {icone}
      <span className="hidden sm:block">{libelle}</span>
    </Link>
  );
}

// Réexport pratique pour la cloche (icône par défaut si le composant client n'est pas chargé).
export const IconeCloche = Bell;
