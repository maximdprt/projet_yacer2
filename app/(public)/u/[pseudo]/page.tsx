import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { MessageFormulaire } from "@/components/ui/champs";
import { CartePost } from "@/components/projets/carte-post";
import { EnTeteProfil } from "@/components/profil/en-tete-profil";
import {
  BarreOnglets,
  ListeActivite,
  ListeExperiences,
  ListeRecommandations,
  SectionProfil,
  type ActiviteCommentaire,
  type RecommandationAffichee,
} from "@/components/profil/sections";
import { getMonProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_AUTEUR, SELECT_PROJET, completerProjets } from "@/lib/requetes";
import type { Experience, Onglet, ProfilPublic } from "@/lib/types";

type Props = {
  params: Promise<{ pseudo: string }>;
  searchParams: Promise<{ onglet?: string; bienvenue?: string; ecole?: string }>;
};

async function chargerProfil(pseudo: string) {
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("profils_publics").select("*").eq("pseudo", pseudo.toLowerCase()).maybeSingle();
  return data as ProfilPublic | null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pseudo } = await params;
  const profil = await chargerProfil(pseudo);
  if (!profil) return { title: "Profil introuvable" };
  return {
    title: `${profil.prenom} ${profil.nom}`,
    description: profil.titre ?? `Profil de ${profil.prenom} ${profil.nom}`,
  };
}

/**
 * Profil public (sert aussi de portfolio) : en-tête, liens, À propos,
 * Compétences, Projets rangés par onglets, Expériences tech, Recommandations
 * affichées, Activité. Le lien du CV n'est visible que des membres connectés.
 */
export default async function PageProfil({ params, searchParams }: Props) {
  const { pseudo } = await params;
  const { onglet, bienvenue, ecole } = await searchParams;
  const profil = await chargerProfil(pseudo);
  if (!profil) notFound();

  const supabase = await creerClientServeur();
  const moi = await getMonProfil();
  const estMoi = moi?.id === profil.id;

  // Lectures en parallèle (toutes soumises à la RLS du visiteur).
  const [
    ecoleRes,
    entrepriseRes,
    ongletsRes,
    experiencesRes,
    recosRes,
    commentairesRes,
    abonnesRes,
    suitRes,
    cvRes,
    ecrireRes,
  ] = await Promise.all([
    profil.ecole_id ? supabase.from("ecoles").select("nom").eq("id", profil.ecole_id).maybeSingle() : null,
    profil.entreprise_id ? supabase.from("entreprises").select("nom").eq("id", profil.entreprise_id).maybeSingle() : null,
    supabase.from("onglets").select("*").eq("profil_id", profil.id).order("ordre").order("created_at"),
    supabase.from("experiences").select("*").eq("profil_id", profil.id).order("debut", { ascending: false }),
    supabase
      .from("portes")
      .select(
        `id, message, poste_vise, repondu_at, created_at, projet:projets(id, titre), pro:profils!portes_pro_id_fkey(${SELECT_AUTEUR})`,
      )
      .eq("junior_id", profil.id)
      .eq("type", "recommandation")
      .eq("affichee", true)
      .order("repondu_at", { ascending: false }),
    supabase
      .from("commentaires")
      .select("id, contenu, created_at, projet:projets(id, titre)")
      .eq("auteur_id", profil.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("abonnements").select("suiveur_id", { count: "exact", head: true }).eq("suivi_id", profil.id),
    moi && !estMoi
      ? supabase.from("abonnements").select("suivi_id").eq("suiveur_id", moi.id).eq("suivi_id", profil.id).maybeSingle()
      : null,
    moi ? supabase.rpc("cv_url_de", { p: profil.id }) : null,
    moi && !estMoi ? supabase.rpc("peut_ecrire", { a: moi.id, b: profil.id }) : null,
  ]);

  const onglets = (ongletsRes.data ?? []) as Onglet[];
  const ongletActif = onglet && onglets.some((o) => o.id === onglet) ? onglet : null;

  let requeteProjets = supabase
    .from("projets")
    .select(SELECT_PROJET)
    .eq("auteur_id", profil.id)
    .order("created_at", { ascending: false })
    .limit(30);
  if (ongletActif) requeteProjets = requeteProjets.eq("onglet_id", ongletActif);
  const { data: lignesProjets } = await requeteProjets;
  const projets = await completerProjets(supabase, lignesProjets, moi?.id ?? null);

  const recommandations = (recosRes.data ?? []) as unknown as RecommandationAffichee[];
  const commentaires = (commentairesRes.data ?? []) as unknown as ActiviteCommentaire[];
  const junior = profil.statut !== "en_poste";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-4">
        {bienvenue && estMoi && (
          <MessageFormulaire succes="Ton profil est créé ! Complète-le, puis publie ton premier projet." />
        )}
        {ecole === "ok" && estMoi && <MessageFormulaire succes="Tu as rejoint l'espace de ton école." />}
        {ecole === "erreur" && estMoi && <MessageFormulaire erreur="Code d'école inconnu." />}

        <EnTeteProfil
          profil={profil}
          ecoleNom={(ecoleRes?.data?.nom as string | undefined) ?? null}
          entrepriseNom={(entrepriseRes?.data?.nom as string | undefined) ?? null}
          cvUrl={(cvRes?.data as string | null | undefined) ?? null}
          connecte={Boolean(moi)}
          estMoi={estMoi}
          suitDeja={Boolean(suitRes?.data)}
          peutEcrire={Boolean(ecrireRes?.data)}
          nbAbonnes={abonnesRes.count ?? 0}
        />

        {profil.a_propos && (
          <SectionProfil titre="À propos">
            <p className="whitespace-pre-wrap text-sm">{profil.a_propos}</p>
          </SectionProfil>
        )}

        {profil.competences.length > 0 && (
          <SectionProfil titre="Compétences">
            <div className="flex flex-wrap gap-2">
              {profil.competences.map((c) => (
                <Badge key={c} couleur="violet" className="text-sm">
                  {c}
                </Badge>
              ))}
            </div>
          </SectionProfil>
        )}

        <section id="projets" aria-labelledby="titre-projets" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="titre-projets" className="text-lg font-medium">
              Projets
            </h2>
            {estMoi && (
              <Link href="/publier" className="text-sm text-violet-texte underline">
                Publier un projet
              </Link>
            )}
          </div>
          <BarreOnglets pseudo={profil.pseudo} onglets={onglets} actif={ongletActif} />
          {projets.length === 0 ? (
            <p className="rounded-[12px] border border-bordure bg-white p-5 text-sm text-texte-doux">
              {ongletActif ? "Aucun projet dans cet onglet." : "Aucun projet publié pour l'instant."}
            </p>
          ) : (
            projets.map((p) => <CartePost key={p.id} projet={p} moi={moi} />)
          )}
        </section>

        <SectionProfil titre="Expériences tech">
          <ListeExperiences experiences={(experiencesRes.data ?? []) as Experience[]} />
        </SectionProfil>

        {(junior || recommandations.length > 0) && (
          <SectionProfil titre="Recommandations">
            <ListeRecommandations recommandations={recommandations} />
          </SectionProfil>
        )}
      </div>

      <aside className="space-y-4">
        <SectionProfil titre="Activité">
          <ListeActivite
            commentaires={commentaires}
            projets={projets.slice(0, 5).map((p) => ({ id: p.id, titre: p.titre, created_at: p.created_at }))}
          />
        </SectionProfil>
        <p className="px-2 text-xs text-texte-doux">
          Cette page sert de portfolio public. Le lien du CV n&apos;est visible que des membres connectés.
        </p>
      </aside>
    </div>
  );
}
