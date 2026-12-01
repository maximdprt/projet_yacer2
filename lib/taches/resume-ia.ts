import "server-only";
import { DepotIndisponible, lireDepot } from "@/lib/github";
import { obtenirFournisseurIA } from "@/lib/ia";
import { demainUtc, lireLimite, quotaAtteint } from "@/lib/regles/limites";
import { ReporterTache, type Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `resume_ia` : résumé DESCRIPTIF du dépôt GitHub public (section 9).
 * - sautée si le junior a décoché le résumé ;
 * - limite quotidienne SUMMARY_DAILY_LIMIT vérifiée AVANT l'appel ;
 * - aucune donnée personnelle envoyée : dépôt + déclaration « Ce que j'ai fait moi-même » ;
 * - chaque appel est noté dans journal_ia.
 */
export const gestionnaireResumeIA: Gestionnaire = {
  async executer(tache, { admin, maintenant }) {
    const projetId = String(tache.donnees.projet_id ?? "");
    const { data: projet } = await admin
      .from("projets")
      .select("id, github_url, fait_moi_meme, resume_active, resume_statut")
      .eq("id", projetId)
      .maybeSingle();

    if (!projet) return "projet supprimé";
    // Case décochée → aucun appel à l'IA.
    if (!projet.resume_active || projet.resume_statut !== "en_attente") return "résumé non demandé";

    const journaliser = (ligne: {
      modele: string;
      statut: "ok" | "erreur" | "refus_limite" | "depot_indisponible";
      tokens_entree?: number | null;
      tokens_sortie?: number | null;
      duree_ms?: number | null;
    }) => admin.from("journal_ia").insert({ projet_id: projet.id, ...ligne });

    const modele = process.env.MISTRAL_MODEL || "mistral-small-latest";

    // Limite quotidienne (sous le quota gratuit), vérifiée avant l'appel.
    const { data: nb } = await admin.rpc("nb_resumes_aujourdhui");
    if (quotaAtteint(Number(nb ?? 0), lireLimite("SUMMARY_DAILY_LIMIT", 200))) {
      await journaliser({ modele, statut: "refus_limite" });
      throw new ReporterTache(demainUtc(maintenant), "Limite quotidienne de résumés atteinte.");
    }

    // Lecture du dépôt public (rien n'est stocké en dehors du résumé).
    let depot;
    try {
      depot = await lireDepot(projet.github_url);
    } catch (e) {
      if (e instanceof DepotIndisponible) {
        await admin
          .from("projets")
          .update({ resume_statut: "indisponible", resume_ia: null })
          .eq("id", projet.id)
          .eq("github_url", projet.github_url);
        await journaliser({ modele, statut: "depot_indisponible" });
        return "dépôt privé ou introuvable";
      }
      throw e;
    }

    const debut = Date.now();
    try {
      const sortie = await obtenirFournisseurIA().resumer({ depot, declaration: projet.fait_moi_meme });
      await journaliser({
        modele: sortie.modele,
        statut: "ok",
        tokens_entree: sortie.tokensEntree ?? null,
        tokens_sortie: sortie.tokensSortie ?? null,
        duree_ms: Date.now() - debut,
      });
      // On n'écrit que si le lien n'a pas changé entre-temps et que le junior n'a pas retiré son accord.
      await admin
        .from("projets")
        .update({ resume_ia: sortie.resume, resume_statut: "ok" })
        .eq("id", projet.id)
        .eq("github_url", projet.github_url)
        .eq("resume_active", true);
      return "résumé enregistré";
    } catch (e) {
      await journaliser({ modele, statut: "erreur", duree_ms: Date.now() - debut });
      throw e;
    }
  },

  // Après 5 échecs : le résumé est marqué indisponible (le worker alerte l'équipe).
  async surEchecDefinitif(tache, { admin }) {
    await admin
      .from("projets")
      .update({ resume_statut: "indisponible" })
      .eq("id", String(tache.donnees.projet_id ?? ""))
      .eq("resume_statut", "en_attente");
  },
};
