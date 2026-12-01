"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { COLONNES_AUTEUR, type Commentaire, type PostDetail, type ResultatAction } from "@/lib/types";

const uuid = z.uuid();

async function moiConnecte() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, moiId: data.user?.id ?? null };
}

// ---------------------------------------------------------------------------
// Fil (chargement de la suite, 10 posts à la fois)
// ---------------------------------------------------------------------------
const schemaFil = z.object({
  onglet: z.enum(["decouvrir", "abonnements"]).default("decouvrir"),
  secteurs: z.array(z.string()).default([]),
  lat: z.number().nullable().default(null),
  lng: z.number().nullable().default(null),
  rayon: z.number().int().nullable().default(null),
  curseur: z.string().nullable().default(null),
  auteur: z.uuid().nullable().default(null),
});
export type FiltresFil = z.input<typeof schemaFil>;

export async function chargerFil(filtres: FiltresFil): Promise<PostDetail[]> {
  const f = schemaFil.parse(filtres);
  const supabase = await creerClientServeur();
  if (f.auteur) {
    let requete = supabase.from("posts_details").select("*").eq("auteur_id", f.auteur).order("created_at", { ascending: false }).limit(10);
    if (f.curseur) requete = requete.lt("created_at", f.curseur);
    const { data } = await requete;
    return (data as PostDetail[]) ?? [];
  }
  const { data } = await supabase.rpc("fil", {
    onglet: f.onglet,
    secteurs: f.secteurs,
    lat: f.lat,
    lng: f.lng,
    rayon_km: f.rayon,
    limite: 10,
    curseur: f.curseur,
  });
  return (data as PostDetail[]) ?? [];
}

// ---------------------------------------------------------------------------
// J'aime
// ---------------------------------------------------------------------------
export async function basculerJaime(postId: string, aimer: boolean): Promise<ResultatAction> {
  if (!uuid.safeParse(postId).success) return { ok: false, erreur: "Post invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour aimer un post." };
  const { error } = aimer
    ? await supabase.from("jaime").upsert({ post_id: postId, profil_id: moiId }, { onConflict: "post_id,profil_id", ignoreDuplicates: true })
    : await supabase.from("jaime").delete().eq("post_id", postId).eq("profil_id", moiId);
  if (error) return { ok: false, erreur: "Impossible pour le moment." };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Commentaires et réponses
// ---------------------------------------------------------------------------
export async function chargerCommentaires(postId: string): Promise<Commentaire[]> {
  if (!uuid.safeParse(postId).success) return [];
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("commentaires")
    .select(`id, post_id, auteur_id, parent_id, contenu, created_at, auteur:profils!commentaires_auteur_id_fkey(${COLONNES_AUTEUR})`)
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  return (data as unknown as Commentaire[]) ?? [];
}

const schemaCommentaire = z.object({
  postId: z.uuid(),
  contenu: z.string().trim().min(1, "Écris quelque chose.").max(1500, "1 500 caractères maximum."),
  parentId: z.uuid().nullable().optional(),
});

export async function commenter(entree: z.input<typeof schemaCommentaire>): Promise<ResultatAction<Commentaire>> {
  const d = schemaCommentaire.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour commenter." };
  const { data, error } = await supabase
    .from("commentaires")
    .insert({ post_id: d.data.postId, auteur_id: moiId, contenu: d.data.contenu, parent_id: d.data.parentId ?? null })
    .select(`id, post_id, auteur_id, parent_id, contenu, created_at, auteur:profils!commentaires_auteur_id_fkey(${COLONNES_AUTEUR})`)
    .single();
  if (error) return { ok: false, erreur: "Commentaire non envoyé." };
  return { ok: true, donnees: data as unknown as Commentaire };
}

export async function supprimerCommentaire(id: string): Promise<ResultatAction> {
  const { supabase, moiId } = await moiConnecte();
  if (!moiId || !uuid.safeParse(id).success) return { ok: false, erreur: "Action impossible." };
  const { error } = await supabase.from("commentaires").delete().eq("id", id).eq("auteur_id", moiId);
  return error ? { ok: false, erreur: "Suppression impossible." } : { ok: true };
}

// ---------------------------------------------------------------------------
// Abonnements et cloche
// ---------------------------------------------------------------------------
export async function basculerAbonnement(cibleId: string, suivre: boolean): Promise<ResultatAction> {
  if (!uuid.safeParse(cibleId).success) return { ok: false, erreur: "Profil invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour t'abonner." };
  if (moiId === cibleId) return { ok: false, erreur: "Tu ne peux pas t'abonner à toi-même." };
  const { error } = suivre
    ? await supabase.from("abonnements").upsert({ suiveur_id: moiId, suivi_id: cibleId }, { onConflict: "suiveur_id,suivi_id", ignoreDuplicates: true })
    : await supabase.from("abonnements").delete().eq("suiveur_id", moiId).eq("suivi_id", cibleId);
  if (error) return { ok: false, erreur: "Impossible pour le moment." };
  revalidatePath("/accueil");
  return { ok: true };
}

export async function basculerCloche(cibleId: string, active: boolean): Promise<ResultatAction> {
  if (!uuid.safeParse(cibleId).success) return { ok: false, erreur: "Profil invalide." };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi d'abord." };
  // Activer la cloche abonne aussi au compte.
  const { error } = await supabase
    .from("abonnements")
    .upsert({ suiveur_id: moiId, suivi_id: cibleId, cloche: active }, { onConflict: "suiveur_id,suivi_id" });
  return error ? { ok: false, erreur: "Impossible pour le moment." } : { ok: true };
}

// ---------------------------------------------------------------------------
// Recommandations (règles et anti-abus appliqués en base, section 6)
// ---------------------------------------------------------------------------
const schemaReco = z.object({
  cibleId: z.uuid(),
  postId: z.uuid().nullable().optional(),
  message: z.string().trim().max(280, "280 caractères maximum.").optional(),
});

export async function recommander(entree: z.input<typeof schemaReco>): Promise<ResultatAction<{ compte: boolean }>> {
  const d = schemaReco.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour recommander." };
  if (moiId === d.data.cibleId) return { ok: false, erreur: "On ne peut pas se recommander soi-même." };
  const { data, error } = await supabase
    .from("recommandations")
    .insert({ auteur_id: moiId, cible_id: d.data.cibleId, post_id: d.data.postId ?? null, message: d.data.message || null })
    .select("compte")
    .single();
  if (error) {
    if (error.code === "23505") return { ok: false, erreur: "Tu as déjà recommandé ce profil." };
    if (error.message.includes("20 recommandations")) return { ok: false, erreur: "Limite atteinte : 20 recommandations par jour." };
    return { ok: false, erreur: "Recommandation impossible." };
  }
  revalidatePath("/profil");
  return { ok: true, donnees: { compte: data.compte } };
}

export async function retirerRecommandation(cibleId: string): Promise<ResultatAction> {
  const { supabase, moiId } = await moiConnecte();
  if (!moiId || !uuid.safeParse(cibleId).success) return { ok: false, erreur: "Action impossible." };
  const { error } = await supabase.from("recommandations").delete().eq("auteur_id", moiId).eq("cible_id", cibleId);
  if (error) return { ok: false, erreur: "Impossible pour le moment." };
  revalidatePath("/profil");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Signalements (DSA) et blocage
// ---------------------------------------------------------------------------
const schemaSignalement = z.object({
  cibleType: z.enum(["post", "commentaire", "profil", "message", "offre"]),
  cibleId: z.uuid(),
  raison: z.string().trim().min(3, "Explique en quelques mots.").max(1000),
});

export async function signaler(entree: z.input<typeof schemaSignalement>): Promise<ResultatAction> {
  const d = schemaSignalement.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour signaler." };
  const { error } = await supabase
    .from("signalements")
    .insert({ auteur_id: moiId, cible_type: d.data.cibleType, cible_id: d.data.cibleId, raison: d.data.raison });
  return error ? { ok: false, erreur: "Signalement non envoyé." } : { ok: true, message: "Merci, l'équipe de modération va regarder." };
}

export async function basculerBlocage(cibleId: string, bloquer: boolean): Promise<ResultatAction> {
  const { supabase, moiId } = await moiConnecte();
  if (!moiId || !uuid.safeParse(cibleId).success || moiId === cibleId) return { ok: false, erreur: "Action impossible." };
  if (bloquer) {
    const { error } = await supabase.from("blocages").upsert({ auteur_id: moiId, cible_id: cibleId }, { onConflict: "auteur_id,cible_id", ignoreDuplicates: true });
    if (error) return { ok: false, erreur: "Blocage impossible." };
    await supabase.from("abonnements").delete().eq("suiveur_id", moiId).eq("suivi_id", cibleId);
  } else {
    const { error } = await supabase.from("blocages").delete().eq("auteur_id", moiId).eq("cible_id", cibleId);
    if (error) return { ok: false, erreur: "Impossible pour le moment." };
  }
  revalidatePath("/accueil");
  revalidatePath("/messages");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Création et suppression d'un post
// Les fichiers sont déjà envoyés par le navigateur dans le bucket « medias »
// (images converties en WebP, vidéos MP4 avec leur couverture) : on enregistre ici
// le post et la liste de ses médias.
// ---------------------------------------------------------------------------
const schemaMedia = z.object({
  type: z.enum(["image", "video", "gif"]),
  chemin: z.string().min(3),
  couverture_chemin: z.string().nullable().optional(),
  largeur: z.number().int().positive().nullable().optional(),
  hauteur: z.number().int().positive().nullable().optional(),
  duree_s: z.number().max(60.5, "60 secondes maximum.").nullable().optional(),
});
const schemaPost = z
  .object({
    texte: z.string().trim().min(1, "Le texte est obligatoire.").max(3000, "3 000 caractères maximum."),
    visibilite: z.enum(["public", "abonnes"]),
    github_url: z
      .string()
      .trim()
      .regex(/^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/, "Le lien doit avoir la forme https://github.com/owner/repo")
      .or(z.literal(""))
      .optional(),
    secteur: z.string().optional(),
    hashtags: z.array(z.string().trim().regex(/^[\p{L}0-9_]{1,40}$/u)).max(10).default([]),
    medias: z.array(schemaMedia).max(10),
  })
  .refine(
    (p) => {
      const images = p.medias.filter((m) => m.type === "image").length;
      const autres = p.medias.length - images;
      return autres === 0 || (autres === 1 && images === 0);
    },
    { message: "Un post contient jusqu'à 10 images, ou une vidéo, ou un GIF." },
  );

export async function creerPost(entree: z.input<typeof schemaPost>): Promise<ResultatAction<{ id: string }>> {
  const d = schemaPost.safeParse(entree);
  if (!d.success) return { ok: false, erreur: d.error.issues[0].message };
  const { supabase, moiId } = await moiConnecte();
  if (!moiId) return { ok: false, erreur: "Connecte-toi pour publier." };
  if (d.data.medias.some((m) => !m.chemin.startsWith(`${moiId}/`))) return { ok: false, erreur: "Média invalide." };

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      auteur_id: moiId,
      texte: d.data.texte,
      visibilite: d.data.visibilite,
      github_url: d.data.github_url || null,
      secteur: d.data.secteur || null,
      hashtags: d.data.hashtags,
    })
    .select("id")
    .single();
  if (error || !post) return { ok: false, erreur: "Publication impossible." };

  if (d.data.medias.length) {
    const { error: erreurMedias } = await supabase
      .from("medias")
      .insert(d.data.medias.map((m, ordre) => ({ ...m, post_id: post.id, ordre })));
    if (erreurMedias) {
      await supabase.from("posts").delete().eq("id", post.id);
      return { ok: false, erreur: "Les médias n'ont pas pu être enregistrés." };
    }
  }
  revalidatePath("/accueil");
  revalidatePath("/profil");
  return { ok: true, donnees: { id: post.id } };
}

export async function supprimerPost(id: string): Promise<ResultatAction> {
  const { supabase, moiId } = await moiConnecte();
  if (!moiId || !uuid.safeParse(id).success) return { ok: false, erreur: "Action impossible." };
  const { data: medias } = await supabase.from("medias").select("chemin, couverture_chemin").eq("post_id", id);
  // Les posts de démo sont protégés par la base (migration 8) : 0 ligne supprimée = refus.
  const { data: supprimes, error } = await supabase.from("posts").delete().eq("id", id).eq("auteur_id", moiId).select("id");
  if (error || !supprimes?.length) return { ok: false, erreur: "Ce post de démonstration ne peut pas être supprimé." };
  const fichiers = (medias ?? []).flatMap((m) => [m.chemin, m.couverture_chemin]).filter((c): c is string => !!c && c.startsWith(`${moiId}/`));
  if (fichiers.length) await supabase.storage.from("medias").remove(fichiers);
  revalidatePath("/accueil");
  revalidatePath("/profil");
  return { ok: true };
}
