import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, DoorOpen, FolderGit2, Inbox, Sparkles } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_PROJET, completerProjets } from "@/lib/requetes";
import { TAILLE_PAGE_FIL } from "@/lib/constantes";
import { APP_NAME } from "@/lib/config";
import { Card } from "@/components/ui/card";
import { styleBouton } from "@/components/ui/button";
import { Avatar } from "@/components/avatar";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { CartePost } from "@/components/post/carte-post";
import { Composeur } from "@/components/post/composeur";
import { cn, dateRelative, nomComplet } from "@/lib/utils";
import type { CouleurBanniere, ElementFil, Onglet, ProjetAvecAuteur, Statut } from "@/lib/types";

export const metadata: Metadata = { title: "Accueil" };

// Nombre maximal de posts chargés d'un coup (la fonction SQL fil() plafonne à 50).
const MAX_CHARGES = 50;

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
  statut: Statut;
  derniere_recommandation: string;
};
type Suggestion = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  github_pseudo: string | null;
  statut: Statut;
  raison: string;
};
type Annonce = { pseudo: string; prenom: string; nom: string; entreprise_nom: string; ecole_nom: string; valide_at: string };
type LigneFil = { projet_id: string; republie_par: string | null; republication_commentaire: string | null; date_fil: string };

/**
 * Accueil (fil), 3 colonnes comme LinkedIn :
 *  - gauche : carte profil, vues du profil, recommandations reçues, raccourcis ;
 *  - centre : « Commencer un post », « Trier par : Récents », posts et republications ;
 *  - droite : juniors recommandés cette semaine, « Ajouter à votre fil », pied de page.
 * Le fil est chronologique : AUCUN algorithme ne choisit quels juniors montrer.
 */
export default async function PageFil({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; vue?: string; composer?: string }>;
}) {
  const r = await searchParams;
  const page = Math.max(0, Number.parseInt(r.page ?? "0", 10) || 0);
  const vueEnregistres = r.vue === "enregistres";
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  // « Voir plus » : on recharge les posts déjà vus + 10 (jusqu'à 50), puis par fenêtres de 50.
  const voulu = (page + 1) * TAILLE_PAGE_FIL;
  const limite = Math.min(voulu, MAX_CHARGES);
  const decalage = Math.max(0, voulu - MAX_CHARGES);

  const depuis90j = new Date(Date.now() - 90 * 86400_000).toISOString().slice(0, 10);

  const [filRes, enregRes, juniorsRes, suggestionsRes, annoncesRes, abonnementsRes, ongletsRes, vuesRes, recosRes] =
    await Promise.all([
      vueEnregistres
        ? Promise.resolve({ data: [] as LigneFil[] })
        : supabase.rpc("fil", { p_limite: limite + 1, p_decalage: decalage }),
      vueEnregistres
        ? supabase.from("enregistrements").select("projet_id, created_at").eq("profil_id", moi.id).order("created_at", { ascending: false }).limit(50)
        : Promise.resolve({ data: [] as { projet_id: string; created_at: string }[] }),
      supabase.rpc("juniors_recommandes_semaine"),
      supabase.rpc("suggestions_reseau", { p_limite: 3 }),
      supabase.rpc("annonces_alternance"),
      supabase.from("abonnements").select("suivi_id").eq("suiveur_id", moi.id),
      supabase.from("onglets").select("*").eq("profil_id", moi.id).order("ordre"),
      supabase.from("vues_profil").select("nombre").eq("profil_id", moi.id).gte("jour", depuis90j),
      supabase.from("portes").select("id", { count: "exact", head: true }).eq("junior_id", moi.id).eq("affichee", true),
    ]);

  // Éléments du fil (posts et republications) dans l'ordre chronologique.
  const lignesFil: LigneFil[] = vueEnregistres
    ? ((enregRes.data ?? []) as { projet_id: string; created_at: string }[]).map((e) => ({
        projet_id: e.projet_id,
        republie_par: null,
        republication_commentaire: null,
        date_fil: e.created_at,
      }))
    : ((filRes.data ?? []) as LigneFil[]);
  const voirPlus = !vueEnregistres && lignesFil.length > limite;
  const affichees = vueEnregistres ? lignesFil : lignesFil.slice(0, limite);

  const elements = await chargerElements(supabase, affichees, moi.id);
  const suivis = new Set((abonnementsRes.data ?? []).map((a) => a.suivi_id as string));
  const juniors = (juniorsRes.data ?? []) as JuniorRecommande[];
  const suggestions = (suggestionsRes.data ?? []) as Suggestion[];
  const annonces = (annoncesRes.data ?? []) as Annonce[];
  const onglets = (ongletsRes.data ?? []) as Onglet[];
  const vues = ((vuesRes.data ?? []) as { nombre: number }[]).reduce((s, v) => s + v.nombre, 0);
  const recosRecues = recosRes.count ?? 0;

  return (
    <div className="grid gap-6 md:grid-cols-[225px_minmax(0,1fr)] lg:grid-cols-[225px_minmax(0,555px)_300px]">
      {/* ------------------------------------------------------------ Gauche */}
      <aside aria-label="Mon profil et raccourcis" className="hidden space-y-2 md:block">
        <Card className="overflow-hidden">
          <div className={cn("h-14", COULEUR_BANNIERE[moi.banniere_couleur])} aria-hidden />
          <div className="-mt-8 px-4 pb-4 text-center">
            <Link href={`/in/${moi.pseudo}`} className="inline-block" aria-label="Voir mon profil">
              <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} statut={moi.statut} taille="lg" className="mx-auto" />
            </Link>
            <Link href={`/in/${moi.pseudo}`} className="mt-3 block text-base font-medium hover:underline">
              {nomComplet(moi)}
            </Link>
            {moi.titre && <p className="mt-0.5 text-xs text-texte-doux">{moi.titre}</p>}
          </div>
          <dl className="border-t border-bordure py-2 text-xs">
            <Link href={`/in/${moi.pseudo}`} className="flex justify-between px-4 py-1 hover:bg-fond">
              <dt className="text-texte-doux">Vues du profil</dt>
              <dd className="font-medium text-violet-texte">{vues}</dd>
            </Link>
            <Link href="/demandes" className="flex justify-between px-4 py-1 hover:bg-fond">
              <dt className="text-texte-doux">Recommandations reçues</dt>
              <dd className="font-medium text-violet-texte">{recosRecues}</dd>
            </Link>
          </dl>
        </Card>
        <Card className="py-2 text-sm">
          <nav aria-label="Raccourcis">
            <Raccourci href={`/in/${moi.pseudo}#projets`} icone={<FolderGit2 className="h-4 w-4" aria-hidden />} libelle="Mes projets" />
            <Raccourci href="/demandes" icone={<DoorOpen className="h-4 w-4" aria-hidden />} libelle="Demandes" />
            <Raccourci href="/fil?vue=enregistres" icone={<Bookmark className="h-4 w-4" aria-hidden />} libelle="Enregistrés" actif={vueEnregistres} />
          </nav>
        </Card>
      </aside>

      {/* ------------------------------------------------------------ Centre */}
      <section aria-label="Fil d'actualité" className="min-w-0 space-y-2">
        <Card className="rounded-none border-x-0 p-4 sm:rounded-[16px] sm:border-x">
          <Composeur moi={moi} onglets={onglets} ouvertAuDepart={r.composer === "1"} />
        </Card>

        {vueEnregistres ? (
          <div className="flex items-center justify-between px-4 sm:px-0">
            <h1 className="text-base font-medium">Enregistrés</h1>
            <Link href="/fil" className="text-sm font-medium text-violet-texte hover:underline">Retour au fil</Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-4 text-xs text-texte-doux sm:px-0" role="separator">
            <span className="h-px flex-1 bg-[#c7c7c7]" aria-hidden />
            <span>
              Trier par : <span className="font-medium text-texte">Récents</span>
            </span>
          </div>
        )}

        {elements.length === 0 ? (
          <EtatVide enregistres={vueEnregistres} />
        ) : (
          elements.map((el) => (
            <CartePost
              key={`${el.projet.id}-${el.republie_par?.id ?? "post"}`}
              projet={el.projet}
              moi={moi}
              republiePar={el.republie_par}
              republicationCommentaire={el.republication_commentaire}
              suitAuteur={suivis.has(el.projet.auteur_id)}
            />
          ))
        )}

        {voirPlus && (
          <div className="flex justify-center py-2">
            <Link href={`/fil?page=${page + 1}`} scroll={false} className={styleBouton({ variante: "secondaire" })}>
              Voir plus de posts
            </Link>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------ Droite */}
      <aside aria-label="Suggestions" className="hidden space-y-2 lg:block">
        <Card className="p-4">
          <h2 className="text-base font-medium">Juniors recommandés cette semaine</h2>
          <p className="mt-0.5 text-[11px] text-texte-doux">
            Règle fixe : recommandations affichées depuis 7 jours, de la plus récente à la plus ancienne.{" "}
            <Link href="/comment-ca-marche" className="underline">En savoir plus</Link>
          </p>
          {juniors.length === 0 ? (
            <p className="mt-3 text-xs text-texte-doux">Aucune recommandation affichée cette semaine.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {juniors.map((j) => (
                <li key={j.id} className="flex items-center gap-2">
                  <Avatar prenom={j.prenom} nom={j.nom} githubPseudo={j.github_pseudo} statut={j.statut} taille="sm" />
                  <div className="min-w-0">
                    <Link href={`/in/${j.pseudo}`} className="block truncate text-sm font-medium hover:underline">
                      {nomComplet(j)}
                    </Link>
                    <p className="truncate text-xs text-texte-doux">{j.titre ?? "Junior"} · {dateRelative(j.derniere_recommandation)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="text-base font-medium">Ajouter à votre fil</h2>
          {suggestions.length === 0 ? (
            <p className="mt-3 text-xs text-texte-doux">Renseigne ton école et tes domaines pour voir des suggestions.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {suggestions.map((s) => (
                <li key={s.id} className="flex items-start gap-2">
                  <Avatar prenom={s.prenom} nom={s.nom} githubPseudo={s.github_pseudo} statut={s.statut} taille="md" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/in/${s.pseudo}`} className="block truncate text-sm font-medium hover:underline">
                      {nomComplet(s)}
                    </Link>
                    <p className="line-clamp-2 text-xs text-texte-doux">{s.titre ?? s.raison}</p>
                    <BoutonSuivre suiviId={s.id} suitDeja={false} connecte className="mt-1 border border-texte-doux" />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link href="/reseau" className="mt-3 block text-sm font-medium text-texte-doux hover:text-violet-texte">
            Voir toutes les suggestions →
          </Link>
        </Card>

        {annonces.length > 0 && (
          <Card className="p-4">
            <h2 className="text-base font-medium">Alternances signées</h2>
            <ul className="mt-2 space-y-2">
              {annonces.map((a) => (
                <li key={`${a.pseudo}-${a.valide_at}`} className="text-xs text-texte-doux">
                  <Link href={`/in/${a.pseudo}`} className="font-medium text-texte hover:underline">
                    {a.prenom} {a.nom}
                  </Link>{" "}
                  rejoint {a.entreprise_nom} en alternance 🎉
                </li>
              ))}
            </ul>
          </Card>
        )}

        <footer className="px-4 text-center text-xs text-texte-doux">
          <nav aria-label="Liens légaux" className="flex flex-wrap justify-center gap-x-3 gap-y-1">
            <Link href="/comment-ca-marche" className="hover:text-violet-texte hover:underline">Comment ça marche</Link>
            <Link href="/regles" className="hover:text-violet-texte hover:underline">Règles</Link>
            <Link href="/confidentialite" className="hover:text-violet-texte hover:underline">Confidentialité</Link>
            <Link href="/mentions-legales" className="hover:text-violet-texte hover:underline">Mentions légales</Link>
          </nav>
          <p className="mt-2">
            <span className="font-mono font-medium text-violet-texte">{APP_NAME}</span> · gratuit pour les juniors, toujours.
          </p>
        </footer>
      </aside>
    </div>
  );
}

/** Charge les posts du fil (une requête) et les membres qui les ont republiés. */
async function chargerElements(
  supabase: Awaited<ReturnType<typeof creerClientServeur>>,
  lignes: LigneFil[],
  moiId: string,
): Promise<ElementFil[]> {
  if (lignes.length === 0) return [];
  const idsProjets = [...new Set(lignes.map((l) => l.projet_id))];
  const idsRepublieurs = [...new Set(lignes.map((l) => l.republie_par).filter((x): x is string => !!x))];

  const [projetsRes, republieursRes] = await Promise.all([
    supabase.from("projets").select(SELECT_PROJET).in("id", idsProjets),
    idsRepublieurs.length
      ? supabase.from("profils").select("id, pseudo, prenom, nom").in("id", idsRepublieurs)
      : Promise.resolve({ data: [] as { id: string; pseudo: string; prenom: string; nom: string }[] }),
  ]);

  const projets = await completerProjets(supabase, (projetsRes.data ?? []) as Record<string, unknown>[], moiId);
  const parId = new Map<string, ProjetAvecAuteur>(projets.map((p) => [p.id, p]));
  const republieurs = new Map(
    ((republieursRes.data ?? []) as { id: string; pseudo: string; prenom: string; nom: string }[]).map((p) => [p.id, p]),
  );

  return lignes.flatMap((l) => {
    const projet = parId.get(l.projet_id);
    if (!projet) return [];
    return [
      {
        projet,
        republie_par: l.republie_par ? (republieurs.get(l.republie_par) ?? null) : null,
        republication_commentaire: l.republication_commentaire,
        date_fil: l.date_fil,
      },
    ];
  });
}

function Raccourci({ href, icone, libelle, actif }: { href: string; icone: React.ReactNode; libelle: string; actif?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={cn("flex items-center gap-2 px-4 py-2 font-medium hover:bg-fond", actif ? "text-violet-texte" : "text-texte")}
    >
      {icone}
      {libelle}
    </Link>
  );
}

/** État vide illustré et encourageant. */
function EtatVide({ enregistres }: { enregistres: boolean }) {
  return (
    <Card className="space-y-3 p-8 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-violet-clair text-violet" aria-hidden>
        {enregistres ? <Inbox className="h-8 w-8" /> : <Sparkles className="h-8 w-8" />}
      </span>
      {enregistres ? (
        <>
          <h2 className="text-base font-medium">Aucun post enregistré</h2>
          <p className="text-sm text-texte-doux">Utilise « … » puis « Enregistrer » sur un post pour le retrouver ici.</p>
        </>
      ) : (
        <>
          <h2 className="text-base font-medium">Publie ton premier projet</h2>
          <p className="text-sm text-texte-doux">
            Ton fil se remplit avec les projets des membres que tu suis, de tes domaines et de ton école.
            Partage un projet GitHub pour recevoir tes premiers conseils.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/fil?composer=1" className={styleBouton({ variante: "principal" })}>Commencer un post</Link>
            <Link href="/reseau" className={styleBouton({ variante: "secondaire" })}>Trouver des membres à suivre</Link>
          </div>
        </>
      )}
    </Card>
  );
}
