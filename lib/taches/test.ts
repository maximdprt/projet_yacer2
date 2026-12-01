import "server-only";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `test` : sert à vérifier la file (étape 2).
 * `donnees.echouer = true` la fait échouer pour tester les nouvelles tentatives et l'alerte.
 */
export const gestionnaireTest: Gestionnaire = {
  async executer(tache) {
    console.info(`[tache test] ${tache.id} tentative ${tache.tentatives}`);
    if (tache.donnees.echouer) throw new Error("Échec volontaire (tâche de test).");
    return "tâche de test traitée";
  },
};
