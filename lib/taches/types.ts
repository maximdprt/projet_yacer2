import type { SupabaseClient } from "@supabase/supabase-js";
import type { Tache } from "@/lib/types";

/** Contexte fourni à chaque gestionnaire par le worker. */
export type ContexteTache = {
  /** Client service_role (contourne la RLS) : uniquement côté serveur. */
  admin: SupabaseClient;
  maintenant: Date;
};

/**
 * Un gestionnaire par type de tâche. Pour ajouter un traitement en arrière-plan :
 * écrire un fichier dans lib/taches/ et l'enregistrer dans lib/taches/index.ts.
 * `executer` peut renvoyer un court texte de compte rendu (journalisé, sans donnée personnelle).
 */
export type Gestionnaire = {
  executer(tache: Tache, ctx: ContexteTache): Promise<string | void>;
  /** Appelé une seule fois quand la tâche passe définitivement en « echec ». */
  surEchecDefinitif?(tache: Tache, ctx: ContexteTache, erreur: string): Promise<void>;
};

/**
 * Lever cette erreur reporte la tâche à `jusqua` SANS consommer de tentative
 * (ex. quota d'e-mails du jour atteint : on réessaie demain, rien n'est perdu).
 */
export class ReporterTache extends Error {
  constructor(
    public readonly jusqua: Date,
    raison: string,
  ) {
    super(raison);
    this.name = "ReporterTache";
  }
}
