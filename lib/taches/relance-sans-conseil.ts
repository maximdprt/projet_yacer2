import "server-only";
import { SITE_URL } from "@/lib/config";
import { alerterEquipe } from "@/lib/alertes";
import type { Gestionnaire } from "@/lib/taches/types";

/**
 * Tâche `relance_sans_conseil` (9 h UTC, chaque jour) : e-mail à l'équipe avec
 * la liste de TOUS les projets (hors démo) publiés il y a plus de 48 h et encore
 * sans conseil, pour relancer un pro à la main. Aucun e-mail automatique aux pros.
 * Pour chaque projet : son lien, les domaines de l'auteur et le nombre de pros
 * vérifiés de ces domaines.
 */
export const gestionnaireRelanceSansConseil: Gestionnaire = {
  async executer(_tache, { admin, maintenant }) {
    const il_y_a_48h = new Date(maintenant.getTime() - 48 * 3600 * 1000).toISOString();
    const [{ data: projets, error }, { data: pros, error: errPros }] = await Promise.all([
      admin
        .from("projets")
        .select("id, titre, created_at, auteur:profils!projets_auteur_id_fkey(domaines)")
        .eq("demo", false)
        .is("premier_conseil_at", null)
        .lte("created_at", il_y_a_48h)
        .order("created_at", { ascending: true })
        .limit(200),
      admin.from("profils").select("domaines").eq("pro_verifie", true).eq("statut", "en_poste").eq("demo", false),
    ]);
    if (error || errPros) throw new Error(`Lecture impossible : ${(error ?? errPros)?.message}`);
    if (!projets || projets.length === 0) return "aucun projet à relancer";

    const lignes = projets.map((p) => {
      const auteur = (Array.isArray(p.auteur) ? p.auteur[0] : p.auteur) as { domaines: string[] } | null;
      const domaines = auteur?.domaines ?? [];
      const nbPros = (pros ?? []).filter((pro) => (pro.domaines as string[]).some((d) => domaines.includes(d))).length;
      const jours = Math.floor((maintenant.getTime() - new Date(p.created_at as string).getTime()) / 86_400_000);
      return `• « ${p.titre} » (${jours} j) — ${SITE_URL}/projet/${p.id} — domaines : ${domaines.join(", ") || "non renseignés"} — ${nbPros} pro(s) vérifié(s) de ces domaines`;
    });

    await alerterEquipe(
      `${projets.length} projet(s) sans conseil depuis 48 h`,
      ["Ces projets attendent toujours un premier conseil. Relance un pro du même domaine à la main.", ...lignes].join("\n"),
    );
    return `${projets.length} projet(s) listé(s)`;
  },
};
