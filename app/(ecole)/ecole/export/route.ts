import type { NextRequest } from "next/server";
import { getEspaceEcole, LIBELLE_STATUT_ELEVE, lireFormation, type EleveEcole } from "@/lib/ecole";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { getNomsSecteurs } from "@/lib/donnees";

/**
 * Export CSV des élèves de l'école (bouton « Exporter » du tableau de bord).
 * Même données que le tableau : des nombres de messages et de candidatures, jamais leur contenu.
 * Séparateur « ; » et BOM UTF-8 pour qu'Excel en français ouvre le fichier correctement.
 */
export async function GET(request: NextRequest) {
  const espace = await getEspaceEcole();
  if (!espace) return new Response("Accès réservé aux admins de l'école.", { status: 403 });
  const { ecole } = espace;
  const formation = lireFormation(ecole, request.nextUrl.searchParams.get("formation") ?? undefined);

  const supabase = await creerClientServeur();
  const [{ data, error }, nomsSecteurs] = await Promise.all([
    supabase.rpc("eleves_ecole", { p_ecole: ecole.id, filtre: "tous", p_formation: formation }),
    getNomsSecteurs(),
  ]);
  if (error) return new Response("Export impossible.", { status: 500 });

  const entetes = [
    "Prénom", "Nom", "Pseudo", "Formation", "Secteur", "Ville", "Élève vérifié", "Recommandations",
    "Messages de recruteurs", "Messages de recruteurs (30 j)", "Candidatures", "Entretiens", "Statut", "Entreprise d'alternance",
  ];
  const lignes = ((data as EleveEcole[] | null) ?? []).map((e) => [
    e.prenom, e.nom, e.pseudo, e.formation ?? "", e.secteur ? nomsSecteurs[e.secteur] ?? e.secteur : "", e.commune_nom ?? "",
    e.eleve_verifie ? "oui" : "non", e.nb_recos, e.msg_recruteurs, e.msg_recruteurs_30j, e.candidatures, e.entretiens,
    LIBELLE_STATUT_ELEVE[e.statut] ?? e.statut, e.entreprise_alternance ?? "",
  ]);
  const csv = "﻿" + [entetes, ...lignes].map((l) => l.map(cellule).join(";")).join("\r\n") + "\r\n";
  const nomFichier = `eleves-${ecole.slug}${formation ? "-" + formation.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomFichier}"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Une cellule CSV : entre guillemets si besoin, et protégée contre les formules (=, +, -, @). */
function cellule(valeur: string | number): string {
  let texte = String(valeur);
  if (typeof valeur === "string" && /^[=+\-@\t\r]/.test(texte)) texte = `'${texte}`;
  return /[";\r\n]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte;
}
