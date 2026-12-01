"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";

/**
 * Présence en ligne (Supabase Presence) — le point noir de la messagerie :
 * - un seul canal « presence:globale » pour toute l'app, ouvert par <Presence /> ;
 * - je m'y annonce seulement si j'affiche mon statut (réglage « statut en ligne affiché ») ;
 * - vu_en_ligne_at est mis à jour toutes les 60 s tant que l'onglet est visible
 *   (sert aussi au critère « activité récente » du classement).
 */
let enLigne = new Set<string>();
const abonnes = new Set<() => void>();
let canal: RealtimeChannel | null = null;

function publier(ids: Set<string>) {
  enLigne = ids;
  abonnes.forEach((f) => f());
}

export function Presence({ moi }: { moi: { id: string; afficher_en_ligne: boolean } }) {
  useEffect(() => {
    const supabase = creerClientNavigateur();
    let annule = false;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (annule) return;
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      canal = supabase.channel("presence:globale", { config: { presence: { key: moi.id } } });
      canal
        .on("presence", { event: "sync" }, () => publier(new Set(Object.keys(canal?.presenceState() ?? {}))))
        .subscribe(async (statut) => {
          if (statut === "SUBSCRIBED" && moi.afficher_en_ligne) await canal?.track({ id: moi.id });
        });
    })();
    const marquer = () => {
      if (document.visibilityState === "visible") void supabase.rpc("marquer_en_ligne");
    };
    marquer();
    const minuteur = setInterval(marquer, 60_000);
    return () => {
      annule = true;
      clearInterval(minuteur);
      if (canal) void supabase.removeChannel(canal);
      canal = null;
    };
  }, [moi.id, moi.afficher_en_ligne]);
  return null;
}

function sAbonner(f: () => void) {
  abonnes.add(f);
  return () => abonnes.delete(f);
}

/** Vrai si le membre est connecté en ce moment (et affiche son statut). */
export function useEnLigne(id: string | null | undefined): boolean {
  const ids = useSyncExternalStore(sAbonner, () => enLigne, () => enLigne);
  return !!id && ids.has(id);
}
