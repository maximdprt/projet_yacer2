import "server-only";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `purge_conservation` (3 h UTC) : applique les durées de la règle 6.
 * La fonction SQL purger_conservation() supprime les lignes expirées et renvoie
 * les fichiers de preuves à effacer et les comptes à supprimer ; ici on fait ce
 * que le SQL ne peut pas faire (Storage, comptes Auth).
 */
export const gestionnairePurgeConservation: Gestionnaire = {
  async executer(_tache, { admin }) {
    const { data, error } = await admin.rpc("purger_conservation");
    if (error) throw new Error(`purger_conservation impossible : ${error.message}`);
    const { chemins = [], comptes = [] } = (data ?? {}) as { chemins?: string[]; comptes?: string[] };

    // Preuves : supprimées 12 mois après la décision de l'école.
    if (chemins.length > 0) {
      const { error: errStockage } = await admin.storage.from("preuves").remove(chemins);
      if (errStockage) throw new Error(`Suppression des preuves impossible : ${errStockage.message}`);
    }

    // Comptes inactifs depuis 2 ans et prévenus il y a plus de 30 jours :
    // la suppression du compte Auth efface tout en cascade (messages compris).
    let supprimes = 0;
    for (const id of comptes) {
      const { error: errCompte } = await admin.auth.admin.deleteUser(id);
      if (!errCompte) supprimes++;
    }

    const { data: expirees } = await admin.rpc("expirer_invitations");
    return `${chemins.length} preuve(s), ${supprimes} compte(s), ${expirees ?? 0} invitation(s) expirée(s)`;
  },
};
