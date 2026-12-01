"use client";
import { useEffect } from "react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";

/**
 * Enregistre la visite du profil (carte « vues du profil ») et, si le visiteur est recruteur,
 * passe à « vue » les candidatures envoyées par ce membre à son entreprise.
 */
export function VueProfil({ profilId, recruteur }: { profilId: string; recruteur: boolean }) {
  useEffect(() => {
    const supabase = creerClientNavigateur();
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user || data.user.id === profilId) return;
      await supabase.from("vues_profil").insert({ profil_id: profilId, vu_par: data.user.id });
      if (recruteur) await supabase.rpc("marquer_candidatures_vues", { p_membre: profilId });
    })();
  }, [profilId, recruteur]);
  return null;
}
