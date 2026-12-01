"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";

/**
 * « Sacha écrit… » en temps réel : Supabase Broadcast sur le canal de la
 * conversation. Rien n'est enregistré en base.
 */
export function useEcrit(conversationId: string, moi: { id: string; prenom: string }) {
  const [quiEcrit, setQuiEcrit] = useState<string | null>(null);
  const canalRef = useRef<ReturnType<ReturnType<typeof creerClientNavigateur>["channel"]> | null>(null);
  const dernierEnvoi = useRef(0);
  const effacement = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = creerClientNavigateur();
    const canal = supabase.channel(`ecrit:${conversationId}`, { config: { broadcast: { self: false } } });
    canal
      .on("broadcast", { event: "ecrit" }, ({ payload }) => {
        const p = payload as { id: string; prenom: string };
        if (p.id === moi.id) return;
        setQuiEcrit(p.prenom);
        if (effacement.current) clearTimeout(effacement.current);
        // L'indicateur disparaît 4 s après la dernière frappe reçue.
        effacement.current = setTimeout(() => setQuiEcrit(null), 4000);
      })
      .on("broadcast", { event: "envoye" }, () => setQuiEcrit(null))
      .subscribe();
    canalRef.current = canal;
    return () => {
      if (effacement.current) clearTimeout(effacement.current);
      canalRef.current = null;
      void supabase.removeChannel(canal);
    };
  }, [conversationId, moi.id]);

  /** À appeler à chaque frappe : au plus un signal toutes les 2 secondes. */
  const signalerFrappe = useCallback(() => {
    const maintenant = Date.now();
    if (maintenant - dernierEnvoi.current < 2000) return;
    dernierEnvoi.current = maintenant;
    void canalRef.current?.send({ type: "broadcast", event: "ecrit", payload: { id: moi.id, prenom: moi.prenom } });
  }, [moi.id, moi.prenom]);

  /** À appeler après un envoi : efface l'indicateur chez l'autre. */
  const signalerEnvoi = useCallback(() => {
    dernierEnvoi.current = 0;
    void canalRef.current?.send({ type: "broadcast", event: "envoye", payload: { id: moi.id } });
  }, [moi.id]);

  return { quiEcrit, signalerFrappe, signalerEnvoi };
}
