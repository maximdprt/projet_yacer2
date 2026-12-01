import "server-only";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `prevenance_inactivite` (3 h UTC) : prévient les comptes inactifs
 * depuis 2 ans (notification + e-mail obligatoire). La suppression suit 30 jours
 * plus tard si le membre ne revient pas (purge_conservation).
 */
export const gestionnairePrevenanceInactivite: Gestionnaire = {
  async executer(_tache, { admin }) {
    const { data, error } = await admin.rpc("prevenir_inactivite");
    if (error) throw new Error(`prevenir_inactivite impossible : ${error.message}`);
    return `${data ?? 0} compte(s) prévenu(s)`;
  },
};
