// Types et lectures de la messagerie, utilisables côté serveur et côté navigateur
// (on passe le client Supabase en paramètre). La RLS ne laisse voir que mes conversations.
import type { SupabaseClient } from "@supabase/supabase-js";
import { COLONNES_AUTEUR, type Auteur } from "@/lib/types";

/** Une ligne de la vue conversations_liste. */
export type LigneConversation = {
  conversation_id: string;
  dernier_message_at: string;
  dernier_lu_at: string;
  bloque_par_moi: boolean;
  autre_dernier_lu_at: string;
  interlocuteur_id: string;
  interlocuteur_pseudo: string;
  interlocuteur_prenom: string;
  interlocuteur_nom: string;
  interlocuteur_titre: string | null;
  interlocuteur_avatar: string | null;
  interlocuteur_etoile: boolean;
  interlocuteur_verifie: boolean;
  interlocuteur_recruteur: boolean;
  interlocuteur_entreprise: string | null;
  interlocuteur_entreprise_logo: string | null;
  dernier_message_id: string | null;
  dernier_auteur_id: string | null;
  apercu: string;
  nb_non_lus: number;
};

export type TypeMessage = "texte" | "offre" | "post" | "profil";

export type Message = {
  id: string;
  conversation_id: string;
  auteur_id: string;
  contenu: string;
  type: TypeMessage;
  ref_id: string | null;
  supprime: boolean;
  created_at: string;
  /** Message pas encore confirmé par le serveur (envoi optimiste). */
  enAttente?: boolean;
};

export const COLONNES_MESSAGE = "id, conversation_id, auteur_id, contenu, type, ref_id, supprime, created_at";

/** Données d'une carte partagée dans une conversation. */
export type CarteOffre = {
  type: "offre";
  id: string;
  titre: string;
  contrat: string;
  commune_nom: string | null;
  mode: string;
  entreprise: { nom: string; logo_url: string | null } | null;
};
export type CartePost = {
  type: "post";
  id: string;
  texte: string;
  github_url: string | null;
  couverture: string | null;
  auteur: { pseudo: string; prenom: string; nom: string };
};
export type CarteProfil = { type: "profil"; id: string; profil: Auteur };
export type Carte = CarteOffre | CartePost | CarteProfil;

/** Clé d'une carte dans le dictionnaire : « type:id ». */
export const cleCarte = (type: string, id: string) => `${type}:${id}`;

/** Charge les cartes (offres, projets, profils) citées par une liste de messages. */
export async function chargerCartes(supabase: SupabaseClient, messages: Pick<Message, "type" | "ref_id" | "supprime">[]) {
  const ids = (t: TypeMessage) => [...new Set(messages.filter((m) => m.type === t && m.ref_id && !m.supprime).map((m) => m.ref_id as string))];
  const [offres, posts, profils] = [ids("offre"), ids("post"), ids("profil")];
  const cartes: Record<string, Carte> = {};

  const [ro, rp, rpr] = await Promise.all([
    offres.length
      ? supabase.from("offres").select("id, titre, type, commune_nom, mode, entreprises(nom, logo_url)").in("id", offres)
      : Promise.resolve({ data: [] }),
    posts.length ? supabase.from("posts_details").select("id, texte, github_url, medias, auteur").in("id", posts) : Promise.resolve({ data: [] }),
    profils.length ? supabase.from("profils").select(COLONNES_AUTEUR).in("id", profils) : Promise.resolve({ data: [] }),
  ]);

  for (const o of (ro.data ?? []) as unknown as {
    id: string;
    titre: string;
    type: string;
    commune_nom: string | null;
    mode: string;
    entreprises: { nom: string; logo_url: string | null } | null;
  }[]) {
    cartes[cleCarte("offre", o.id)] = { type: "offre", id: o.id, titre: o.titre, contrat: o.type, commune_nom: o.commune_nom, mode: o.mode, entreprise: o.entreprises };
  }
  for (const p of (rp.data ?? []) as unknown as {
    id: string;
    texte: string;
    github_url: string | null;
    medias: { type: string; chemin: string; couverture: string | null }[];
    auteur: { pseudo: string; prenom: string; nom: string };
  }[]) {
    const m = p.medias?.[0];
    const couverture = m ? (m.type === "video" ? m.couverture : m.chemin) : null;
    cartes[cleCarte("post", p.id)] = { type: "post", id: p.id, texte: p.texte, github_url: p.github_url, couverture, auteur: p.auteur };
  }
  for (const a of (rpr.data ?? []) as unknown as Auteur[]) {
    cartes[cleCarte("profil", a.id)] = { type: "profil", id: a.id, profil: a };
  }
  return cartes;
}

/** Mes conversations, la plus récente d'abord. */
export async function chargerConversations(supabase: SupabaseClient): Promise<LigneConversation[]> {
  const { data } = await supabase.from("conversations_liste").select("*").order("dernier_message_at", { ascending: false }).limit(100);
  return (data as LigneConversation[] | null) ?? [];
}
