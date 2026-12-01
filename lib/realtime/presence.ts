"use client";
import { useEffect, useSyncExternalStore } from "react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import type { MonProfil } from "@/lib/types";

/**
 * Présence en ligne (messagerie façon LinkedIn), section 7.4 du cadrage :
 * - « en ligne » : le membre est annoncé sur le canal Supabase Presence global ;
 * - « récent » : vu_en_ligne_at il y a moins de 15 minutes (rpc presences) ;
 * - rien sinon, ou si le membre a masqué son statut (afficher_en_ligne = false :
 *   il ne s'annonce pas, et presences() ne renvoie pas sa date).
 * Rien de tout cela n'est un tri ni une note : c'est un simple indicateur.
 */

export type EtatPresence = "en_ligne" | "recent" | null;

const QUINZE_MINUTES = 15 * 60 * 1000;

// ---------------------------------------------------------------------------
// Petit magasin global (lu avec useSyncExternalStore).
// ---------------------------------------------------------------------------
let enLigne = new Set<string>();
const vusLe = new Map<string, number>(); // id → date (ms) de dernière présence
const demandes = new Set<string>(); // ids déjà demandés à rpc presences
let version = 0;
const abonnes = new Set<() => void>();

function notifier() {
  version += 1;
  abonnes.forEach((f) => f());
}

function sAbonner(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

/** État de présence d'un membre (fonction pure sur le magasin). */
export function etatPresence(id: string | null | undefined): EtatPresence {
  if (!id) return null;
  if (enLigne.has(id)) return "en_ligne";
  const vu = vusLe.get(id);
  if (vu && Date.now() - vu < QUINZE_MINUTES) return "recent";
  return null;
}

// Les demandes « récent » sont regroupées pour faire un seul appel rpc.
let enAttente = new Set<string>();
let minuteur: ReturnType<typeof setTimeout> | null = null;

function demanderPresence(id: string) {
  if (demandes.has(id)) return;
  demandes.add(id);
  enAttente.add(id);
  if (minuteur) return;
  minuteur = setTimeout(async () => {
    const ids = [...enAttente];
    enAttente = new Set();
    minuteur = null;
    const supabase = creerClientNavigateur();
    const { data } = await supabase.rpc("presences", { p_ids: ids });
    for (const ligne of (data ?? []) as { id: string; vu_en_ligne_at: string | null }[]) {
      if (ligne.vu_en_ligne_at) vusLe.set(ligne.id, new Date(ligne.vu_en_ligne_at).getTime());
    }
    notifier();
  }, 150);
}

/** Hook : état de présence d'un membre, mis à jour en temps réel. */
export function useEtatPresence(id: string | null | undefined): EtatPresence {
  useEffect(() => {
    if (id) demanderPresence(id);
  }, [id]);
  useSyncExternalStore(sAbonner, () => version, () => 0);
  return etatPresence(id);
}

/**
 * À monter une seule fois (dans le panneau de messagerie, présent sur toutes les
 * pages connectées) :
 * - rejoint le canal Presence global et ne s'y annonce que si afficher_en_ligne ;
 * - appelle marquer_en_ligne toutes les 60 s tant que l'onglet est visible.
 */
export function usePresence(moi: Pick<MonProfil, "id" | "afficher_en_ligne">) {
  useEffect(() => {
    const supabase = creerClientNavigateur();
    const canal = supabase.channel("presence:membres", {
      config: { presence: { key: moi.id } },
    });

    canal
      .on("presence", { event: "sync" }, () => {
        const etat = canal.presenceState();
        enLigne = new Set(Object.keys(etat));
        notifier();
      })
      .subscribe(async (statut) => {
        if (statut === "SUBSCRIBED" && moi.afficher_en_ligne) {
          await canal.track({ en_ligne_depuis: new Date().toISOString() });
        }
      });

    // Mise à jour de vu_en_ligne_at (sert à l'anneau « récent » et à la règle
    // d'e-mail : pas d'e-mail de message si le destinataire est en ligne).
    const marquer = () => {
      if (document.visibilityState === "visible") void supabase.rpc("marquer_en_ligne");
    };
    marquer();
    const intervalle = setInterval(marquer, 60_000);
    document.addEventListener("visibilitychange", marquer);

    return () => {
      clearInterval(intervalle);
      document.removeEventListener("visibilitychange", marquer);
      void supabase.removeChannel(canal);
    };
  }, [moi.id, moi.afficher_en_ligne]);
}
