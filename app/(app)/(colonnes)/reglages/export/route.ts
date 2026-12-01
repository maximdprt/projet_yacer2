import { NextResponse } from "next/server";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { COLONNES_PROFIL } from "@/lib/types";

/**
 * RGPD : export de mes données en JSON. Toutes les lectures passent par la session du membre :
 * la RLS garantit qu'on ne récupère que ses propres données.
 */
export async function GET() {
  const supabase = await creerClientServeur();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return NextResponse.json({ erreur: "Connexion requise." }, { status: 401 });
  const id = u.user.id;

  const [profil, experiences, posts, commentaires, jaime, abonnements, recosDonnees, recosRecues, candidatures, enregistrees, messages, alternances] =
    await Promise.all([
      supabase.from("profils").select(COLONNES_PROFIL).eq("id", id).maybeSingle(),
      supabase.from("experiences").select("poste, entreprise, ville, debut, fin, technologies, description").eq("profil_id", id),
      supabase.from("posts").select("id, texte, github_url, secteur, hashtags, visibilite, created_at, medias(type, chemin)").eq("auteur_id", id),
      supabase.from("commentaires").select("post_id, contenu, created_at").eq("auteur_id", id),
      supabase.from("jaime").select("post_id").eq("profil_id", id),
      supabase.from("abonnements").select("suivi_id, cloche").eq("suiveur_id", id),
      supabase.from("recommandations").select("cible_id, post_id, secteur, message, created_at").eq("auteur_id", id),
      supabase.from("recommandations").select("auteur_id, post_id, secteur, message, compte, created_at").eq("cible_id", id),
      supabase.from("candidatures").select("offre_id, message, statut, created_at, maj_at").eq("membre_id", id),
      supabase.from("offres_enregistrees").select("offre_id").eq("membre_id", id),
      supabase.from("messages").select("conversation_id, contenu, type, ref_id, created_at").eq("auteur_id", id),
      supabase.from("alternances").select("entreprise, debut, statut, created_at").eq("eleve_id", id),
    ]);

  const donnees = {
    exporte_le: new Date().toISOString(),
    email: u.user.email,
    profil: profil.data,
    experiences: experiences.data ?? [],
    posts: posts.data ?? [],
    commentaires: commentaires.data ?? [],
    jaime: jaime.data ?? [],
    abonnements: abonnements.data ?? [],
    recommandations_donnees: recosDonnees.data ?? [],
    recommandations_recues: recosRecues.data ?? [],
    candidatures: candidatures.data ?? [],
    offres_enregistrees: enregistrees.data ?? [],
    messages_envoyes: messages.data ?? [],
    alternances: alternances.data ?? [],
  };

  return new NextResponse(JSON.stringify(donnees, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sezam-mes-donnees.json"`,
      "Cache-Control": "no-store",
    },
  });
}
