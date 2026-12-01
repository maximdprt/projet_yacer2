import "server-only";
import type { TypeTache } from "@/lib/types";
import type { Gestionnaire } from "@/lib/taches/types";
import { gestionnaireEmail } from "@/lib/taches/email";
import { gestionnaireResumeIA } from "@/lib/taches/resume-ia";
import { gestionnaireDigestPros } from "@/lib/taches/digest-pros";
import { gestionnaireAlerteEquipe } from "@/lib/taches/alerte-equipe";
import { gestionnaireStatsQuotidiennes } from "@/lib/taches/stats-quotidiennes";
import { gestionnaireRelanceSansConseil } from "@/lib/taches/relance-sans-conseil";
import { gestionnairePurgeConservation } from "@/lib/taches/purge-conservation";
import { gestionnairePrevenanceInactivite } from "@/lib/taches/prevenance-inactivite";
import { gestionnaireTest } from "@/lib/taches/test";

/**
 * Registre des gestionnaires : type de tâche → code à exécuter.
 * Le worker est générique ; ajouter un traitement = ajouter une ligne ici
 * (et la valeur du type dans la contrainte SQL de `taches`).
 */
export const GESTIONNAIRES: Record<TypeTache, Gestionnaire> = {
  email: gestionnaireEmail,
  resume_ia: gestionnaireResumeIA,
  digest_pros: gestionnaireDigestPros,
  alerte_equipe: gestionnaireAlerteEquipe,
  stats_quotidiennes: gestionnaireStatsQuotidiennes,
  relance_sans_conseil: gestionnaireRelanceSansConseil,
  purge_conservation: gestionnairePurgeConservation,
  prevenance_inactivite: gestionnairePrevenanceInactivite,
  test: gestionnaireTest,
};

export { ReporterTache } from "@/lib/taches/types";
export type { Gestionnaire, ContexteTache } from "@/lib/taches/types";
