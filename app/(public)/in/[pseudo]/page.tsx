import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MessageFormulaire } from "@/components/ui/champs";
import { CartePost } from "@/components/post/carte-post";
import { EnTeteProfil, type ProjetRecommandable } from "@/components/profil/en-tete-profil";
import {
  BarreOnglets,
  ListeActivite,
  ListeExperiences,
  ListeFormations,
  ListeRecommandations,
  SectionProfil,
  type ActiviteCommentaire,
  type RecommandationAffichee,
} from "@/components/profil/sections";
import { getMonProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_AUTEUR, SELECT_PROJET, completerProjets } from "@/lib/requetes";
import type { Experience, Formation, Onglet, ProfilPublic } from "@/lib/types";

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
 * Profil façon LinkedIn (`/in/[pseudo]`, comme l'URL de LinkedIn), qui sert aussi de portfolio public.
 * Sections en cartes empilées : Infos, Projets (onglets), Activité, Expérience tech, Formation,
 * Compétences, Recommandations. Le lien du CV n'est visible que des membres connectés.
 */
export default async function PageProfil({ params, searchParams }: Props) {
  const { pseudo } = await params;
  const { onglet, bienvenue, ecole } = await searchParams;
  const profil = await chargerProfil(pseudo);
  if (!profil) notFound();

  const supabase = await creerClientServeur();
  const moi = await getMonProfil();
  const estMoi = moi?.id === profil.id;

  // Compteur de vues du profil (sans identité du visiteur ; ignoré pour soi-même côté SQL).
  if (!estMoi) await supabase.rpc("compter_vue_profil", { p_profil: profil.id });

  // Lectures en parallèle (toutes soumises à la RLS du visiteur).
  const [
    ecoleRes,
    entrepriseRes,
    ongletsRes,
    experiencesRes,
    formationsRes,
    recosRes,
    commentairesRes,
    abonnesRes,
    suitRes,
    cvRes,
    ecrireRes,
    tousProjetsRes,
  ] = await Promise.all([
    profil.ecole_id ? supabase.from("ecoles").select("nom").eq("id", profil.ecole_id).maybeSingle() : null,
    profil.entreprise_id ? supabase.from("entreprises").select("nom").eq("id", profil.entreprise_id).maybeSingle() : null,
    supabase.from("onglets").select("*").eq("profil_id", profil.id).order("ordre").order("created_at"),
    supabase.from("experiences").select("*").eq("profil_id", profil.id).order("debut", { ascending: false }),
    supabase.from("formations").select("*").eq("profil_id", profil.id).order("debut", { ascending: false, nullsFirst: false }),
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
    supabase.from("projets").select("id, titre").eq("auteur_id", profil.id),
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

  // Pour un pro vérifié : les projets de ce junior qu'il a commentés (seuls recommandables).
  let projetsRecommandables: ProjetRecommandable[] = [];
  const tousProjets = (tousProjetsRes.data ?? []) as ProjetRecommandable[];
  if (moi?.pro_verifie && !estMoi && tousProjets.length > 0) {
    const { data } = await supabase
      .from("commentaires")
      .select("projet_id")
      .eq("auteur_id", moi.id)
      .in(
        "projet_id",
        tousProjets.map((p) => p.id),
      );
    const commentes = new Set((data ?? []).map((c) => c.projet_id as string));
    projetsRecommandables = tousProjets.filter((p) => commentes.has(p.id));
  }

  const recommandations = (recosRes.data ?? []) as unknown as RecommandationAffichee[];
  const commentaires = (commentairesRes.data ?? []) as unknown as ActiviteCommentaire[];
  const junior = profil.statut !== "en_poste";
  const modif = (ancre: string) => (estMoi ? `/profil/modifier#${ancre}` : null);

  return (
    <div className="grid gap-6 px-4 sm:px-0 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-3">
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
          projetsRecommandables={projetsRecommandables}
          moiProVerifie={Boolean(moi?.pro_verifie)}
        />

        {/* Infos (À propos) */}
        {(profil.a_propos || estMoi) && (
          <SectionProfil id="infos" titre="Infos" lienModifier={modif("a-propos")}>
            {profil.a_propos ? (
              <p className="whitespace-pre-wrap text-sm">{profil.a_propos}</p>
            ) : (
              <p className="text-sm text-texte-doux">Présente-toi en quelques lignes : ce qui te motive, ce que tu cherches.</p>
            )}
          </SectionProfil>
        )}

        {/* Projets (avec les onglets) */}
        <SectionProfil
          id="projets"
          titre="Projets"
          lienModifier={modif("onglets")}
          action={
            estMoi ? (
              <Link href="/fil?composer=1" aria-label="Publier un projet" className="rounded-full p-2 text-texte-doux hover:bg-fond">
                <Plus className="h-5 w-5" aria-hidden />
              </Link>
            ) : null
          }
        >
          <BarreOnglets pseudo={profil.pseudo} onglets={onglets} actif={ongletActif} />
          {projets.length === 0 ? (
            <div className="rounded-[16px] bg-fond p-6 text-center text-sm text-texte-doux">
              {ongletActif ? (
                "Aucun projet dans cet onglet."
              ) : estMoi ? (
                <>
                  <p className="text-base font-medium text-texte">Publie ton premier projet 🚀</p>
                  <p className="mt-1">Un lien GitHub suffit. Des pros pourront le relire et te conseiller.</p>
                  <Link href="/fil?composer=1" className="mt-3 inline-block rounded-full bg-violet px-4 py-1.5 font-medium text-white">
                    Commencer un post
                  </Link>
                </>
              ) : (
                "Aucun projet publié pour l'instant."
              )}
            </div>
          ) : (
            <div className="-mx-6 space-y-3 border-t border-bordure bg-fond px-3 pt-3 sm:px-6">
              {projets.map((p) => (
                <CartePost key={p.id} projet={p} moi={moi} />
              ))}
            </div>
          )}
        </SectionProfil>

        {/* Activité */}
        <SectionProfil id="activite" titre="Activité">
          <ListeActivite
            commentaires={commentaires}
            projets={projets.slice(0, 5).map((p) => ({ id: p.id, titre: p.titre, created_at: p.created_at }))}
          />
        </SectionProfil>

        {/* Expérience tech */}
        {(estMoi || (experiencesRes.data ?? []).length > 0) && (
          <SectionProfil id="experience" titre="Expérience tech" lienModifier={modif("experiences")}>
            <ListeExperiences experiences={(experiencesRes.data ?? []) as Experience[]} />
          </SectionProfil>
        )}

        {/* Formation */}
        {(estMoi || (formationsRes.data ?? []).length > 0) && (
          <SectionProfil id="formation" titre="Formation" lienModifier={modif("formations")}>
            <ListeFormations formations={(formationsRes.data ?? []) as Formation[]} />
          </SectionProfil>
        )}

        {/* Compétences */}
        {(estMoi || profil.competences.length > 0) && (
          <SectionProfil id="competences" titre="Compétences" lienModifier={modif("competences")}>
            {profil.competences.length === 0 ? (
              <p className="text-sm text-texte-doux">Ajoute les technologies que tu maîtrises.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profil.competences.map((c) => (
                  <Badge key={c} couleur="violet" className="font-mono text-sm">
                    {c}
                  </Badge>
                ))}
              </div>
            )}
          </SectionProfil>
        )}

        {/* Recommandations */}
        {(junior || recommandations.length > 0) && (
          <SectionProfil id="recommandations" titre="Recommandations">
            <ListeRecommandations recommandations={recommandations} />
          </SectionProfil>
        )}
      </div>

      <aside className="space-y-3">
        <Card className="p-4 text-sm">
          <p className="font-medium">Profil public</p>
          <p className="mt-1 text-texte-doux">
            Cette page sert de portfolio : nom, titre, projets et recommandations affichées. Le lien du CV n&apos;est visible
            que des membres connectés.
          </p>
          {estMoi && (
            <Link href="/reglages" className="mt-2 inline-block text-violet-texte underline">
              Gérer ma visibilité
            </Link>
          )}
        </Card>
      </aside>
    </div>
  );
}
