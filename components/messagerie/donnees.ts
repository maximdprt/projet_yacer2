import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SELECT_AUTEUR } from "@/lib/requetes";
import type { AuteurResume, Message } from "@/lib/types";

/** Résumé d'une conversation pour la liste de gauche. */
export type ResumeConversation = {
  id: string;
  autre: AuteurResume | null;
  dernierMessage: Message | null;
  nonLus: number;
  bloqueeParMoi: boolean;
  bloqueeParAutre: boolean;
};

/**
 * Charge mes conversations (la RLS ne renvoie que celles où je suis participant),
 * avec l'autre participant, le dernier message et le nombre de messages non lus.
 * Ordre : la plus récemment active en premier.
 */
export async function chargerConversations(supabase: SupabaseClient, moiId: string): Promise<ResumeConversation[]> {
  const { data: mesLignes } = await supabase
    .from("participants")
    .select("conversation_id, bloque")
    .eq("profil_id", moiId);
  const ids = (mesLignes ?? []).map((l) => l.conversation_id as string);
  if (ids.length === 0) return [];

  const [{ data: autres }, { data: messages }] = await Promise.all([
    supabase.from("participants").select("conversation_id, profil_id, bloque").in("conversation_id", ids).neq("profil_id", moiId),
    supabase
      .from("messages")
      .select("*")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const idsAutres = [...new Set((autres ?? []).map((a) => a.profil_id as string))];
  const { data: profils } = idsAutres.length
    ? await supabase.from("profils").select(SELECT_AUTEUR).in("id", idsAutres)
    : { data: [] };
  const profilParId = new Map((profils ?? []).map((p) => [(p as unknown as AuteurResume).id, p as unknown as AuteurResume]));

  const resumes: ResumeConversation[] = ids.map((id) => {
    const autre = (autres ?? []).find((a) => a.conversation_id === id);
    const msgs = (messages ?? []).filter((m) => m.conversation_id === id) as Message[];
    return {
      id,
      autre: autre ? profilParId.get(autre.profil_id as string) ?? null : null,
      dernierMessage: msgs[0] ?? null,
      nonLus: msgs.filter((m) => m.auteur_id !== moiId && !m.lu_at).length,
      bloqueeParMoi: Boolean((mesLignes ?? []).find((l) => l.conversation_id === id)?.bloque),
      bloqueeParAutre: Boolean(autre?.bloque),
    };
  });

  return resumes.sort((a, b) => {
    const da = a.dernierMessage?.created_at ?? "";
    const db = b.dernierMessage?.created_at ?? "";
    return db.localeCompare(da);
  });
}
