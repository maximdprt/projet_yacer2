import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getMonProfil } from "@/lib/auth";
import { SELECT_AUTEUR, SELECT_PROJET, completerProjets } from "@/lib/requetes";
import { CartePost } from "@/components/projets/carte-post";
import { BlocResumeIA } from "@/components/projets/bloc-resume-ia";
import { Commentaires } from "@/components/projets/commentaires";
import { BoutonSupprimerProjet } from "@/components/projets/bouton-supprimer-projet";
import { FormulaireRecommander } from "@/components/portes/formulaire-recommander";
import { FormulaireEchange } from "@/components/portes/formulaire-echange";
import { Card } from "@/components/ui/card";
import { styleBouton } from "@/components/ui/button";
import { LIBELLES_CONSTRUIT_AVEC } from "@/lib/constantes";
import type { Commentaire } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!REGEX_UUID.test(id)) return { title: "Projet introuvable" };
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("projets").select("titre, texte").eq("id", id).maybeSingle();
  if (!data) return { title: "Projet introuvable" };
  return { title: data.titre, description: String(data.texte).slice(0, 160) };
}

/**
 * Page projet : lisible sans connexion (lien public). Contient le post, le résumé IA,
 * les déclarations du junior, les commentaires et, pour un pro autorisé, les deux portes.
 */
export default async function PageProjet({ params }: Props) {
  const { id } = await params;
  if (!REGEX_UUID.test(id)) notFound();

  const supabase = await creerClientServeur();
  const moi = await getMonProfil();

  const { data: ligne } = await supabase.from("projets").select(SELECT_PROJET).eq("id", id).maybeSingle();
  if (!ligne) notFound();
  const [projet] = await completerProjets(supabase, [ligne], moi?.id ?? null);

  const { data: lignesCommentaires } = await supabase
    .from("commentaires")
    .select(`*, auteur:profils!commentaires_auteur_id_fkey(${SELECT_AUTEUR})`)
    .eq("projet_id", id)
    .order("created_at", { ascending: true });
  const commentaires = (lignesCommentaires ?? []) as unknown as Commentaire[];

  const estAuteur = moi?.id === projet.auteur_id;

  // Bouton « Suivre » dans l'en-tête de la carte.
  let suitAuteur: boolean | undefined;
  if (moi && !estAuteur) {
    const { data: abo } = await supabase
      .from("abonnements")
      .select("suivi_id")
      .eq("suiveur_id", moi.id)
      .eq("suivi_id", projet.auteur_id)
      .maybeSingle();
    suitAuteur = !!abo;
  }

  // Portes : la base décide (peut_ouvrir_porte). On l'interroge pour l'affichage.
  const estProVerifie = !!moi?.pro_verifie && moi.statut === "en_poste" && !estAuteur;
  let peutOuvrir = false;
  let entrepriseNom: string | null = null;
  if (moi && estProVerifie) {
    const { data } = await supabase.rpc("peut_ouvrir_porte", { p_pro: moi.id, p_projet: id });
    peutOuvrir = data === true;
    if (moi.entreprise_id) {
      const { data: e } = await supabase.from("entreprises").select("nom").eq("id", moi.entreprise_id).maybeSingle();
      entrepriseNom = (e?.nom as string | undefined) ?? null;
    }
  }

  return (
    <div className="mx-auto max-w-[720px] space-y-4">
      {estAuteur && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link href={`/publier/${projet.id}`} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
            <Pencil className="h-4 w-4" aria-hidden />
            Modifier
          </Link>
          <BoutonSupprimerProjet projetId={projet.id} />
        </div>
      )}

      <CartePost projet={projet} moi={moi} suitAuteur={suitAuteur} />

      <BlocResumeIA
        projetId={projet.id}
        statutInitial={projet.resume_statut}
        resumeInitial={projet.resume_ia}
        estAuteur={estAuteur}
      />

      {/* Les trois blocs de déclaration du junior */}
      <Card className="divide-y divide-bordure">
        <BlocDeclaration titre="Ce que j'ai fait moi-même" texte={projet.fait_moi_meme} />
        <BlocDeclaration titre="Ce que je veux faire relire" texte={projet.a_relire} />
        <BlocDeclaration
          titre="Comment je l'ai construit"
          texte={
            LIBELLES_CONSTRUIT_AVEC[projet.construit_avec] +
            (projet.construit_avec !== "sans_ia" && projet.usage_ia ? `\n\n${projet.usage_ia}` : "")
          }
        />
      </Card>

      {/* Portes : seulement pour un pro vérifié */}
      {estProVerifie && (
        <Card id="porte" className="space-y-4 p-4">
          <h2 className="text-base font-medium">Ce projet t&apos;a convaincu ?</h2>
          {peutOuvrir ? (
            <div className="grid gap-4 md:grid-cols-2">
              <FormulaireRecommander projetId={projet.id} entrepriseNom={entrepriseNom} />
              <FormulaireEchange projetId={projet.id} />
            </div>
          ) : (
            <p className="text-sm text-texte-doux">
              Laisse d&apos;abord un conseil sur ce projet : la recommandation et la proposition d&apos;échange sont
              réservées aux pros qui ont relu le projet.{" "}
              <a href="#commentaires" className="font-medium text-violet-texte underline">
                Écrire un conseil
              </a>
            </p>
          )}
        </Card>
      )}

      <Commentaires projetId={projet.id} commentaires={commentaires} moi={moi} />
    </div>
  );
}

function BlocDeclaration({ titre, texte }: { titre: string; texte: string | null }) {
  return (
    <section className="p-4">
      <h2 className="mb-1 text-sm font-medium">{titre}</h2>
      <p className="whitespace-pre-wrap break-words text-sm text-texte-doux">{texte || "Non renseigné."}</p>
    </section>
  );
}
