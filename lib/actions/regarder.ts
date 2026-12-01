"use server";
import { z } from "zod";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { PostDetail } from "@/lib/types";

/** Contexte d'ouverture de la vue plein écran : l'ordre suit ce contexte (section 5.3). */
const schemaContexte = z.object({
  depuis: z.enum(["fil", "profil", "explorer"]).default("fil"),
  onglet: z.enum(["decouvrir", "abonnements"]).default("decouvrir"),
  secteurs: z.array(z.string()).default([]),
  secteur: z.string().nullable().default(null),
  lat: z.number().nullable().default(null),
  lng: z.number().nullable().default(null),
  rayon: z.number().nullable().default(null),
  auteur: z.uuid().nullable().default(null),
});
export type ContexteRegarder = z.infer<typeof schemaContexte>;

export type Voisins = { post: PostDetail | null; precedent: PostDetail | null; suivant: PostDetail | null };

/** Un post et ses voisins (précédent = plus récent, suivant = plus ancien) dans le même contexte. */
export async function chargerRegarder(postId: string, contexte: Partial<ContexteRegarder>): Promise<Voisins> {
  if (!z.uuid().safeParse(postId).success) return { post: null, precedent: null, suivant: null };
  const c = schemaContexte.parse(contexte);
  const supabase = await creerClientServeur();
  const [precedent, suivant] = await Promise.all([
    supabase.rpc("suite_regarder", { contexte: c, post_id: postId, sens: "precedent" }),
    supabase.rpc("suite_regarder", { contexte: c, post_id: postId, sens: "suivant" }),
  ]);
  const ids = [postId, precedent.data, suivant.data].filter((x): x is string => typeof x === "string");
  const { data } = await supabase.from("posts_details").select("*").in("id", ids);
  const parId = new Map(((data as PostDetail[]) ?? []).map((p) => [p.id, p]));
  return {
    post: parId.get(postId) ?? null,
    precedent: typeof precedent.data === "string" ? (parId.get(precedent.data) ?? null) : null,
    suivant: typeof suivant.data === "string" ? (parId.get(suivant.data) ?? null) : null,
  };
}
