"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { echapperIlike } from "@/lib/utils";
import type { LigneConversation } from "@/lib/types";

export type FiltreConversations = "tous" | "non_lus" | "recruteurs" | "archives";

/**
 * Liste des conversations du membre (vue conversations_liste), tenue à jour en
 * temps réel : tout nouveau message, ou changement de participant (lu, archive),
 * déclenche un rechargement léger. La RLS limite les événements aux conversations
 * du membre.
 */
export function useListeConversations(moiId: string) {
  const [lignes, setLignes] = useState<LigneConversation[]>([]);
  const [chargement, setChargement] = useState(true);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recharger = useCallback(async () => {
    const supabase = creerClientNavigateur();
    const { data } = await supabase
      .from("conversations_liste")
      .select("*")
      .order("dernier_message_at", { ascending: false })
      .limit(100);
    setLignes((data ?? []) as LigneConversation[]);
    setChargement(false);
  }, []);

  useEffect(() => {
    // Premier chargement différé d'un tick (évite un setState synchrone dans l'effet).
    const premier = setTimeout(() => void recharger(), 0);
    const supabase = creerClientNavigateur();
    const plusTard = () => {
      if (minuteur.current) clearTimeout(minuteur.current);
      minuteur.current = setTimeout(() => void recharger(), 300);
    };
    const canal = supabase
      .channel(`liste-conversations:${moiId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, plusTard)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, plusTard)
      .on("postgres_changes", { event: "*", schema: "public", table: "participants" }, plusTard)
      .subscribe();
    return () => {
      clearTimeout(premier);
      if (minuteur.current) clearTimeout(minuteur.current);
      void supabase.removeChannel(canal);
    };
  }, [moiId, recharger]);

  return { lignes, chargement, recharger };
}

/**
 * Filtre et recherche (« Rechercher dans les messages ») : nom de l'interlocuteur,
 * aperçu, et contenu des messages (requête serveur, RLS appliquée).
 */
export function useConversationsFiltrees(lignes: LigneConversation[], filtre: FiltreConversations, recherche: string) {
  const [idsTrouves, setIdsTrouves] = useState<Set<string> | null>(null);
  const terme = recherche.trim();

  useEffect(() => {
    if (terme.length < 2) {
      const t = setTimeout(() => setIdsTrouves(null), 0);
      return () => clearTimeout(t);
    }
    let annule = false;
    const t = setTimeout(async () => {
      const supabase = creerClientNavigateur();
      const { data } = await supabase
        .from("messages")
        .select("conversation_id")
        .ilike("contenu", `%${echapperIlike(terme)}%`)
        .eq("supprime", false)
        .limit(50);
      if (!annule) setIdsTrouves(new Set((data ?? []).map((m) => m.conversation_id as string)));
    }, 250);
    return () => {
      annule = true;
      clearTimeout(t);
    };
  }, [terme]);

  return useMemo(() => {
    const t = terme.toLowerCase();
    return lignes.filter((l) => {
      if (filtre === "archives") {
        if (!l.archivee) return false;
      } else if (l.archivee) {
        return false;
      }
      if (filtre === "non_lus" && l.nb_non_lus === 0) return false;
      if (filtre === "recruteurs" && !l.interlocuteur_recrute) return false;
      if (!t) return true;
      const nom = `${l.interlocuteur_prenom} ${l.interlocuteur_nom}`.toLowerCase();
      return nom.includes(t) || l.apercu.toLowerCase().includes(t) || (idsTrouves?.has(l.conversation_id) ?? false);
    });
  }, [lignes, filtre, terme, idsTrouves]);
}
