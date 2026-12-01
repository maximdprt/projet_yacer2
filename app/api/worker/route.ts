import { NextResponse } from "next/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { GESTIONNAIRES, ReporterTache } from "@/lib/taches";
import { delaiProchaineTentative } from "@/lib/regles/limites";
import { bearerValide } from "@/app/api/ops/_auth";
import type { Tache } from "@/lib/types";

/**
 * Worker de la file de tâches, appelé chaque minute par pg_cron (pg_net).
 * 1. réserve jusqu'à 10 tâches (prendre_taches, FOR UPDATE SKIP LOCKED) ;
 * 2. exécute chaque gestionnaire, une tâche après l'autre ;
 * 3. succès → « faite » ; report → « a_faire » plus tard sans consommer d'essai ;
 *    erreur → nouvel essai après 1, 5, 15, 60 puis 240 min ; après 5 échecs →
 *    « echec » + tâche alerte_equipe (e-mail d'alerte à CONTACT_EMAIL).
 * L'appel chaque minute garde aussi le projet Supabase actif (pas de pause).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TACHES_PAR_PASSAGE = 10;
// Marge de sécurité : on arrête de prendre de nouvelles tâches avant la limite de 60 s.
const BUDGET_MS = 45_000;

export async function POST(request: Request) {
  if (!bearerValide(request, process.env.WORKER_SECRET)) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }

  const admin = creerClientAdmin();
  const debut = Date.now();
  const bilan = { prises: 0, faites: 0, reportees: 0, a_retenter: 0, echecs: 0 };

  const { data, error } = await admin.rpc("prendre_taches", { n: TACHES_PAR_PASSAGE });
  if (error) {
    return NextResponse.json({ erreur: "Réservation des tâches impossible." }, { status: 500 });
  }
  const taches = (data ?? []) as Tache[];
  bilan.prises = taches.length;

  for (const tache of taches) {
    // Plus de temps : on rend la tâche, elle sera reprise au prochain passage.
    if (Date.now() - debut > BUDGET_MS) {
      await admin
        .from("taches")
        .update({ statut: "a_faire", tentatives: Math.max(0, tache.tentatives - 1) })
        .eq("id", tache.id);
      continue;
    }

    const gestionnaire = GESTIONNAIRES[tache.type];
    const ctx = { admin, maintenant: new Date() };

    try {
      if (!gestionnaire) throw new Error(`Aucun gestionnaire pour le type « ${tache.type} ».`);
      const compteRendu = await gestionnaire.executer(tache, ctx);
      await admin
        .from("taches")
        .update({ statut: "faite", termine_at: new Date().toISOString(), derniere_erreur: null })
        .eq("id", tache.id);
      bilan.faites++;
      if (compteRendu) console.info(`[worker] ${tache.type} ${tache.id} : ${compteRendu}`);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);

      if (e instanceof ReporterTache) {
        // Report (ex. quota du jour atteint) : la tentative n'est pas comptée.
        await admin
          .from("taches")
          .update({
            statut: "a_faire",
            tentatives: Math.max(0, tache.tentatives - 1),
            prochaine_tentative_at: e.jusqua.toISOString(),
            derniere_erreur: message,
          })
          .eq("id", tache.id);
        bilan.reportees++;
        continue;
      }

      const delai = delaiProchaineTentative(tache.tentatives);
      if (delai !== null) {
        await admin
          .from("taches")
          .update({
            statut: "a_faire",
            prochaine_tentative_at: new Date(Date.now() + delai * 60_000).toISOString(),
            derniere_erreur: message.slice(0, 1000),
          })
          .eq("id", tache.id);
        bilan.a_retenter++;
        continue;
      }

      // 5 échecs : abandon définitif, puis e-mail d'alerte à l'équipe (CONTACT_EMAIL).
      await admin
        .from("taches")
        .update({ statut: "echec", termine_at: new Date().toISOString(), derniere_erreur: message.slice(0, 1000) })
        .eq("id", tache.id);
      bilan.echecs++;
      try {
        await gestionnaire?.surEchecDefinitif?.(tache, ctx, message);
      } catch (err) {
        console.error(`[worker] surEchecDefinitif ${tache.id}`, err);
      }
      // Pas d'alerte sur l'échec d'une alerte (évite une boucle si l'envoi d'e-mails est en panne).
      if (tache.type !== "alerte_equipe") {
        await admin.from("taches").insert({
          type: "alerte_equipe",
          donnees: { genre: "echec_tache", tache_id: tache.id, type_tache: tache.type, erreur: message.slice(0, 300) },
        });
      }
    }
  }

  return NextResponse.json({ ...bilan, duree_ms: Date.now() - debut });
}

// GET accepté aussi (pratique pour un appel manuel avec curl), même protection.
export const GET = POST;
