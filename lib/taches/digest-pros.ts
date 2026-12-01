import "server-only";
import { SITE_URL } from "@/lib/config";
import { envoyerAuProfil, verifierQuotaEmails } from "@/lib/taches/email";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `digest_pros` : résumé quotidien, choisi par le pro (case « résumé quotidien »).
 * Contenu : les projets des dernières 24 h dont l'auteur partage un domaine
 * avec le pro, du plus récent au plus ancien (aucun tri algorithmique, règle L2).
 */
export const gestionnaireDigestPros: Gestionnaire = {
  async executer(tache, { admin, maintenant }) {
    const profilId = String(tache.donnees.profil_id ?? "");
    const { data: pro } = await admin
      .from("profils")
      .select("id, domaines, digest_quotidien, statut, demo")
      .eq("id", profilId)
      .maybeSingle();
    if (!pro || pro.demo || !pro.digest_quotidien || pro.statut !== "en_poste") return "digest non demandé";

    const depuis = new Date(maintenant.getTime() - 24 * 3600 * 1000).toISOString();
    const { data: projets, error } = await admin
      .from("projets")
      .select("id, titre, created_at, auteur_id, auteur:profils!projets_auteur_id_fkey(domaines, profil_masque)")
      .gte("created_at", depuis)
      .neq("auteur_id", pro.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(`Lecture des projets impossible : ${error.message}`);

    const domaines = new Set<string>(pro.domaines ?? []);
    const retenus = (projets ?? [])
      .filter((p) => {
        const auteur = (Array.isArray(p.auteur) ? p.auteur[0] : p.auteur) as
          | { domaines: string[]; profil_masque: boolean }
          | null;
        return auteur && !auteur.profil_masque && auteur.domaines.some((d) => domaines.has(d));
      })
      .slice(0, 15)
      .map((p) => ({ titre: p.titre as string, url: `${SITE_URL}/projet/${p.id}` }));

    if (retenus.length === 0) return "aucun nouveau projet";

    await verifierQuotaEmails(admin, maintenant);
    const envoye = await envoyerAuProfil(admin, pro.id, "digest_pros", {}, { projets: retenus });
    return envoye ? `digest envoyé (${retenus.length} projets)` : "digest ignoré";
  },
};
