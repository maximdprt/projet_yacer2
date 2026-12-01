"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { envoyerMessage, marquerLu } from "@/lib/actions/messagerie";
import type { LigneConversation, Message, ReactionMessage } from "@/lib/types";

/** Message affiché : un message réel, ou un message optimiste en cours d'envoi / en erreur. */
export type MessageAffiche = Message & {
  etat?: "envoi" | "erreur";
  erreur?: string;
};

export type ProjetCarte = { id: string; titre: string; github_url: string; texte: string };
export type PorteCarte = { id: string; type: "recommandation" | "echange"; lien_rdv: string | null; poste_vise: string | null };

const LIMITE = 200;

/**
 * Une conversation en temps réel (section 7.4) :
 * - messages (insertions et suppressions) via Realtime, RLS appliquée ;
 * - réactions emoji ;
 * - « Vu » : dernier_lu_at de l'autre participant (Realtime sur participants) ;
 * - envoi OPTIMISTE : le message s'affiche tout de suite, passe en erreur si l'envoi
 *   échoue, avec « Réessayer » ;
 * - lecture : marque la conversation lue à l'ouverture et à chaque message reçu
 *   quand la fenêtre est active.
 */
export function useDiscussion(conversationId: string, moiId: string, active: boolean) {
  const [infos, setInfos] = useState<LigneConversation | null>(null);
  const [messages, setMessages] = useState<MessageAffiche[]>([]);
  const [reactions, setReactions] = useState<ReactionMessage[]>([]);
  const [projets, setProjets] = useState<Record<string, ProjetCarte>>({});
  const [portes, setPortes] = useState<Record<string, PorteCarte>>({});
  const [chargement, setChargement] = useState(true);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Charge les cartes (projets envoyés, portes) manquantes.
  const chargerCartes = useCallback(async (liste: Message[]) => {
    const supabase = creerClientNavigateur();
    const idsProjets = [...new Set(liste.map((m) => m.projet_id).filter(Boolean))] as string[];
    const idsPortes = [...new Set(liste.map((m) => m.porte_id).filter(Boolean))] as string[];
    if (idsProjets.length) {
      const { data } = await supabase.from("projets_publics").select("id, titre, github_url, texte").in("id", idsProjets);
      setProjets((p) => ({ ...p, ...Object.fromEntries((data ?? []).map((x) => [x.id as string, x as ProjetCarte])) }));
    }
    if (idsPortes.length) {
      const { data } = await supabase.from("portes").select("id, type, lien_rdv, poste_vise").in("id", idsPortes);
      setPortes((p) => ({ ...p, ...Object.fromEntries((data ?? []).map((x) => [x.id as string, x as PorteCarte])) }));
    }
  }, []);

  const lire = useCallback(() => {
    if (activeRef.current && document.visibilityState === "visible") void marquerLu(conversationId);
  }, [conversationId]);

  useEffect(() => {
    let annule = false;
    const supabase = creerClientNavigateur();

    async function charger() {
      const [ligne, msgs] = await Promise.all([
        supabase.from("conversations_liste").select("*").eq("conversation_id", conversationId).maybeSingle(),
        supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: false })
          .limit(LIMITE),
      ]);
      if (annule) return;
      const liste = ((msgs.data ?? []) as Message[]).reverse();
      setInfos((ligne.data as LigneConversation | null) ?? null);
      setMessages(liste);
      setChargement(false);
      if (liste.length) {
        const { data } = await supabase
          .from("reactions_messages")
          .select("*")
          .in("message_id", liste.map((m) => m.id));
        if (!annule) setReactions((data ?? []) as ReactionMessage[]);
      }
      void chargerCartes(liste);
      lire();
    }
    void charger();

    const canal = supabase
      .channel(`discussion:${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        ({ new: ligne }) => {
          const m = ligne as Message;
          setMessages((liste) => (liste.some((x) => x.id === m.id) ? liste : [...liste, m]));
          void chargerCartes([m]);
          if (m.auteur_id !== moiId) lire();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        ({ new: ligne }) => {
          const m = ligne as Message;
          setMessages((liste) => liste.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
        },
      )
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "reactions_messages" }, ({ new: ligne }) => {
        const r = ligne as ReactionMessage;
        setReactions((liste) =>
          liste.some((x) => x.message_id === r.message_id && x.profil_id === r.profil_id && x.emoji === r.emoji)
            ? liste
            : [...liste, r],
        );
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "reactions_messages" }, ({ old: ligne }) => {
        const r = ligne as Partial<ReactionMessage>;
        setReactions((liste) =>
          liste.filter((x) => !(x.message_id === r.message_id && x.profil_id === r.profil_id && x.emoji === r.emoji)),
        );
      })
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "participants", filter: `conversation_id=eq.${conversationId}` },
        ({ new: ligne }) => {
          const p = ligne as { profil_id: string; dernier_lu_at: string; bloque: boolean; archivee: boolean; sourdine: boolean };
          setInfos((i) => {
            if (!i) return i;
            if (p.profil_id === moiId) {
              return { ...i, bloque_par_moi: p.bloque, archivee: p.archivee, sourdine: p.sourdine, dernier_lu_at: p.dernier_lu_at };
            }
            return { ...i, autre_dernier_lu_at: p.dernier_lu_at, bloque_par_autre: p.bloque };
          });
        },
      )
      .subscribe();

    return () => {
      annule = true;
      void supabase.removeChannel(canal);
    };
  }, [conversationId, moiId, chargerCartes, lire]);

  // Quand la fenêtre redevient active, on marque la conversation lue.
  useEffect(() => {
    if (active) lire();
  }, [active, lire]);

  /** Envoi optimiste ; `idOptimiste` permet de « Réessayer » un message en erreur. */
  const envoyer = useCallback(
    async (contenu: string, type: "texte" | "like" | "post" = "texte", projetId: string | null = null, idOptimiste?: string) => {
      const tempId = idOptimiste ?? `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const brouillon: MessageAffiche = {
        id: tempId,
        conversation_id: conversationId,
        auteur_id: moiId,
        contenu: type === "like" ? "👍" : contenu,
        type,
        projet_id: projetId,
        porte_id: null,
        supprime: false,
        created_at: new Date().toISOString(),
        etat: "envoi",
      };
      setMessages((liste) => (idOptimiste ? liste.map((m) => (m.id === tempId ? brouillon : m)) : [...liste, brouillon]));

      const r = await envoyerMessage(conversationId, contenu, type, projetId);
      if (r.ok && r.donnees) {
        const reel = r.donnees;
        setMessages((liste) => {
          const sansTemp = liste.filter((m) => m.id !== tempId);
          return sansTemp.some((m) => m.id === reel.id) ? sansTemp : [...sansTemp, reel];
        });
        if (projetId) void chargerCartes([reel]);
        return true;
      }
      setMessages((liste) =>
        liste.map((m) => (m.id === tempId ? { ...m, etat: "erreur", erreur: r.ok ? "Erreur inconnue." : r.erreur } : m)),
      );
      return false;
    },
    [conversationId, moiId, chargerCartes],
  );

  /** Mise à jour locale immédiate (suppression, réaction) en attendant le temps réel. */
  const majLocale = {
    supprimer: (id: string) =>
      setMessages((liste) => liste.map((m) => (m.id === id ? { ...m, supprime: true, contenu: "", projet_id: null } : m))),
    ajouterReaction: (r: ReactionMessage) => setReactions((liste) => [...liste, r]),
    retirerReaction: (messageId: string, emoji: string) =>
      setReactions((liste) => liste.filter((x) => !(x.message_id === messageId && x.profil_id === moiId && x.emoji === emoji))),
    infos: (champs: Partial<LigneConversation>) => setInfos((i) => (i ? { ...i, ...champs } : i)),
  };

  return { infos, messages, reactions, projets, portes, chargement, envoyer, majLocale };
}
