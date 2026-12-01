import Link from "next/link";
import { Briefcase, Home, MessageSquareText, Search, School, Users } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getEcoleAdministree } from "@/lib/auth";
import { Avatar } from "@/components/avatar";
import { Cloche } from "@/components/notifications/cloche";
import { LienNav } from "@/components/layout/lien-nav";
import { deconnexion } from "@/lib/actions/session";
import type { MonProfil } from "@/lib/types";

/**
 * Barre du haut, fixe et blanche, comme LinkedIn :
 * logo « [Nom] » + recherche à gauche ; à droite, icônes avec libellé dessous :
 * Accueil, Réseau, Talents (si en poste, équivalent de « Emplois »), Messagerie,
 * Notifications (pastilles rouges), Vous (menu), et Écoles pour un admin d'école.
 */
export async function BarreHaut({ moi }: { moi: MonProfil | null }) {
  let nonLues = 0;
  let messagesNonLus = 0;
  let ecoleId: string | null = null;
  if (moi) {
    const supabase = await creerClientServeur();
    const [notifs, messages] = await Promise.all([
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", moi.id).eq("lu", false),
      supabase.rpc("nb_conversations_non_lues"),
    ]);
    nonLues = notifs.count ?? 0;
    messagesNonLus = (messages.data as number | null) ?? 0;
    ecoleId = await getEcoleAdministree();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-bordure bg-white">
      <nav aria-label="Navigation principale" className="mx-auto flex h-[52px] max-w-[1128px] items-center gap-2 px-4">
        <Link
          href={moi ? "/fil" : "/"}
          className="shrink-0 rounded-[10px] bg-violet px-2.5 py-1 font-mono text-sm font-medium text-white"
        >
          {APP_NAME}
        </Link>

        <form action="/recherche" method="get" role="search" className="relative hidden w-full max-w-[280px] md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-texte-doux" aria-hidden />
          <label htmlFor="recherche-globale" className="sr-only">Rechercher</label>
          <input
            id="recherche-globale"
            name="q"
            type="search"
            placeholder="Recherche"
            className="h-9 w-full rounded-full bg-[#edf3f8] pl-9 pr-3 text-sm placeholder:text-texte-doux focus-visible:bg-white"
          />
        </form>

        <div className="ml-auto flex items-stretch">
          {moi ? (
            <>
              <div className="hidden items-stretch md:flex">
                <LienNav href="/fil" libelle="Accueil" icone={<Home className="h-6 w-6" aria-hidden />} />
                <LienNav href="/reseau" libelle="Réseau" icone={<Users className="h-6 w-6" aria-hidden />} />
                {moi.statut === "en_poste" && (
                  <LienNav href="/talents" libelle="Talents" icone={<Briefcase className="h-6 w-6" aria-hidden />} />
                )}
                <LienNav
                  href="/messagerie"
                  libelle="Messagerie"
                  pastille={messagesNonLus}
                  icone={<MessageSquareText className="h-6 w-6" aria-hidden />}
                />
                <Cloche profilId={moi.id} nonLues={nonLues} />
              </div>
              <details className="relative">
                <summary className="flex h-full min-w-[64px] cursor-pointer list-none flex-col items-center justify-center text-xs text-texte-doux hover:text-texte">
                  <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} taille="xs" />
                  <span className="mt-0.5 hidden md:block">Vous ▾</span>
                </summary>
                <div className="absolute right-0 mt-1 w-72 rounded-[16px] border border-bordure bg-white p-3 text-sm shadow-lg">
                  <div className="flex items-center gap-3 border-b border-bordure pb-3">
                    <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} statut={moi.statut} taille="md" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{moi.prenom} {moi.nom}</p>
                      <p className="truncate text-xs text-texte-doux">{moi.titre}</p>
                    </div>
                  </div>
                  <Link href={`/in/${moi.pseudo}`} className="mt-2 block rounded-full border border-violet px-3 py-1 text-center font-medium text-violet-texte hover:bg-violet-clair">
                    Voir mon profil
                  </Link>
                  <div className="mt-2 border-t border-bordure pt-2">
                    <Link href="/demandes" className="block rounded-md px-2 py-1.5 hover:bg-fond">Demandes</Link>
                    <Link href="/reglages" className="block rounded-md px-2 py-1.5 hover:bg-fond">Réglages et confidentialité</Link>
                    <form action={deconnexion}>
                      <button type="submit" className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-fond">Se déconnecter</button>
                    </form>
                  </div>
                </div>
              </details>
              {ecoleId && (
                <div className="hidden border-l border-bordure pl-1 md:flex">
                  <LienNav href="/ecole" libelle="Écoles" icone={<School className="h-6 w-6" aria-hidden />} />
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/comment-ca-marche" className="hidden px-3 text-sm text-texte-doux hover:text-texte sm:block">
                Comment ça marche
              </Link>
              <Link href="/connexion" className="rounded-full px-4 py-1.5 text-sm font-medium text-texte-doux hover:bg-fond">
                S&apos;identifier
              </Link>
              <Link href="/connexion?profil=junior" className="rounded-full border border-violet px-4 py-1.5 text-sm font-medium text-violet-texte hover:bg-violet-clair">
                S&apos;inscrire
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
