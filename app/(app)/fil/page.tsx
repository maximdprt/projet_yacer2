import type { Metadata } from "next";
import Link from "next/link";
import { Bell, DoorOpen, FilePlus2, MessageSquare, Settings, Users } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_PROJET, completerProjets } from "@/lib/requetes";
import { TAILLE_PAGE_FIL } from "@/lib/constantes";
import { Card, CardTitre } from "@/components/ui/card";
import { styleBouton } from "@/components/ui/button";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { CartePost } from "@/components/projets/carte-post";
import { cn, dateRelative, nomComplet } from "@/lib/utils";
import type { CouleurBanniere } from "@/lib/types";

export const metadata: Metadata = { title: "Fil" };

const COULEUR_BANNIERE: Record<CouleurBanniere, string> = {
  violet: "bg-violet",
  corail: "bg-corail",
  vert: "bg-vert",
  ambre: "bg-ambre",
  rose: "bg-rose",
};

type JuniorRecommande = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  github_pseudo: string | null;
  derniere_recommandation: string;
};
type ProASuivre = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  poste: string | null;
  github_pseudo: string | null;
  entreprise_nom: string | null;
};
type Annonce = { pseudo: string; prenom: string; nom: string; entreprise_nom: string; ecole_nom: string; valide_at: string };

/**
 * Fil d'actualité, 3 colonnes façon LinkedIn.
 * Contenu : projets des membres suivis, de mes domaines, de mon école, et les miens,
 * du plus récent au plus ancien. AUCUN algorithme ne choisit quels juniors montrer (L2.4).
 */
export default async function PageFil({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageBrute } = await searchParams;
  const page = Math.max(0, Number.parseInt(pageBrute ?? "0", 10) || 0);
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  // On demande un élément de plus pour savoir s'il existe une page suivante.
  const [filRes, juniorsRes, prosRes, annoncesRes, abonnesRes, abonnementsRes] = await Promise.all([
    supabase
      .rpc("fil", { p_limite: TAILLE_PAGE_FIL + 1, p_decalage: page * TAILLE_PAGE_FIL })
      .select(SELECT_PROJET),
    supabase.rpc("juniors_recommandes_semaine"),
    supabase.rpc("pros_a_suivre"),
    supabase.rpc("annonces_alternance"),
    supabase.from("abonnements").select("suiveur_id", { count: "exact", head: true }).eq("suivi_id", moi.id),
    supabase.from("abonnements").select("suivi_id").eq("suiveur_id", moi.id),
  ]);

  const lignes = (filRes.data ?? []) as Record<string, unknown>[];
  const pageSuivante = lignes.length > TAILLE_PAGE_FIL;
  const projets = await completerProjets(supabase, lignes.slice(0, TAILLE_PAGE_FIL), moi.id);
  const suivis = new Set((abonnementsRes.data ?? []).map((a) => a.suivi_id as string));

  const juniors = (juniorsRes.data ?? []) as JuniorRecommande[];
  const pros = (prosRes.data ?? []) as ProASuivre[];
  const annonces = (annoncesRes.data ?? []) as Annonce[];

  return (
    <div className="grid gap-6 lg:grid-cols-[225px_minmax(0,560px)_300px] lg:justify-center">
      {/* Colonne de gauche : carte profil + raccourcis */}
      <aside className="space-y-4" aria-label="Mon profil et raccourcis">
        <Card className="overflow-hidden">
          <div className={cn("h-14", COULEUR_BANNIERE[moi.banniere_couleur] ?? "bg-violet")} aria-hidden />
          <div className="-mt-8 px-4 pb-4 text-center">
            <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} className="mx-auto border-2 border-white" />
            <Link href={`/u/${moi.pseudo}`} className="mt-2 block font-medium hover:underline">
              {nomComplet(moi)}
            </Link>
            {moi.titre && <p className="text-xs text-texte-doux">{moi.titre}</p>}
            <div className="mt-2">
              <BadgesMembre membre={moi} />
            </div>
            <p className="mt-3 border-t border-bordure pt-3 text-xs text-texte-doux">
              {abonnesRes.count ?? 0} abonné{(abonnesRes.count ?? 0) > 1 ? "s" : ""} · {suivis.size} suivi{suivis.size > 1 ? "s" : ""}
            </p>
          </div>
        </Card>
        <Card className="p-2">
          <nav aria-label="Raccourcis" className="text-sm">
            <Raccourci href="/publier" icone={<FilePlus2 className="h-4 w-4" aria-hidden />} libelle="Publier un projet" />
            <Raccourci href="/demandes" icone={<DoorOpen className="h-4 w-4" aria-hidden />} libelle="Mes demandes" />
            <Raccourci href="/messages" icone={<MessageSquare className="h-4 w-4" aria-hidden />} libelle="Messages" />
            <Raccourci href="/notifications" icone={<Bell className="h-4 w-4" aria-hidden />} libelle="Notifications" />
            {moi.statut === "en_poste" && (
              <Raccourci href="/talents" icone={<Users className="h-4 w-4" aria-hidden />} libelle="Talents" />
            )}
            <Raccourci href="/reglages" icone={<Settings className="h-4 w-4" aria-hidden />} libelle="Réglages" />
          </nav>
        </Card>
      </aside>

      {/* Colonne centrale : publier + posts */}
      <section className="min-w-0 space-y-4" aria-label="Fil d'actualité">
        <Card className="flex items-center gap-3 p-4">
          <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} />
          <Link
            href="/publier"
            className="flex h-12 flex-1 items-center rounded-full border border-bordure px-4 text-sm font-medium text-texte-doux hover:bg-fond"
          >
            Publier un projet
          </Link>
        </Card>

        {projets.length === 0 && (
          <Card className="p-6 text-center text-sm text-texte-doux">
            {page === 0 ? (
              <>
                Ton fil est vide pour l&apos;instant. Il montre les projets des membres que tu suis, de tes domaines et de ton école.{" "}
                <Link href="/recherche" className="font-medium text-violet-texte underline">
                  Trouver des membres à suivre
                </Link>
              </>
            ) : (
              "Plus aucun projet à afficher."
            )}
          </Card>
        )}

        {projets.map((p) => (
          <CartePost key={p.id} projet={p} moi={moi} suitAuteur={suivis.has(p.auteur_id)} />
        ))}

        {(page > 0 || pageSuivante) && (
          <nav aria-label="Pagination" className="flex items-center justify-between">
            {page > 0 ? (
              <Link href={page === 1 ? "/fil" : `/fil?page=${page - 1}`} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                Précédent
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-texte-doux">Page {page + 1}</span>
            {pageSuivante ? (
              <Link href={`/fil?page=${page + 1}`} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                Suivant
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>

      {/* Colonne de droite */}
      <aside className="space-y-4" aria-label="Suggestions">
        <Card className="p-4">
          <CardTitre>Juniors recommandés cette semaine</CardTitre>
          <p className="mt-1 text-xs text-texte-doux">
            Règle fixe : juniors ayant une recommandation affichée depuis 7 jours, de la plus récente à la plus ancienne.{" "}
            <Link href="/comment-ca-marche" className="underline">
              En savoir plus
            </Link>
          </p>
          {juniors.length === 0 ? (
            <p className="mt-3 text-sm text-texte-doux">Aucune recommandation cette semaine.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {juniors.map((j) => (
                <li key={j.id} className="flex items-center gap-2">
                  <Avatar prenom={j.prenom} nom={j.nom} githubPseudo={j.github_pseudo} taille="sm" />
                  <div className="min-w-0">
                    <Link href={`/u/${j.pseudo}`} className="block truncate text-sm font-medium hover:underline">
                      {nomComplet(j)}
                    </Link>
                    <p className="truncate text-xs text-texte-doux">
                      {j.titre ?? "Junior"} · recommandé {dateRelative(j.derniere_recommandation)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <CardTitre>Pros à suivre</CardTitre>
          {pros.length === 0 ? (
            <p className="mt-3 text-sm text-texte-doux">Tu suis déjà tous les pros vérifiés.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {pros.map((p) => (
                <li key={p.id} className="flex items-start gap-2">
                  <Avatar prenom={p.prenom} nom={p.nom} githubPseudo={p.github_pseudo} taille="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/u/${p.pseudo}`} className="block truncate text-sm font-medium hover:underline">
                      {nomComplet(p)}
                    </Link>
                    <p className="truncate text-xs text-texte-doux">
                      {[p.poste, p.entreprise_nom].filter(Boolean).join(", ") || p.titre}
                    </p>
                    <BoutonSuivre suiviId={p.id} suitDeja={false} connecte className="mt-1 border border-violet/40" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {annonces.length > 0 && (
          <Card className="p-4">
            <CardTitre>Alternances signées</CardTitre>
            <ul className="mt-3 space-y-2 text-sm">
              {annonces.map((a) => (
                <li key={`${a.pseudo}-${a.valide_at}`}>
                  <Link href={`/u/${a.pseudo}`} className="font-medium hover:underline">
                    {a.prenom} {a.nom}
                  </Link>{" "}
                  <span className="text-texte-doux">
                    ({a.ecole_nom}) a signé chez {a.entreprise_nom}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </aside>
    </div>
  );
}

function Raccourci({ href, icone, libelle }: { href: string; icone: React.ReactNode; libelle: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md px-3 py-2 text-texte-doux hover:bg-fond hover:text-texte">
      {icone}
      {libelle}
    </Link>
  );
}
