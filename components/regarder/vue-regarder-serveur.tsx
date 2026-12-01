import { getMoi } from "@/lib/auth";
import { getNomsSecteurs } from "@/lib/donnees";
import { chargerRegarder } from "@/lib/actions/regarder";
import { lireContexte, pageDuContexte } from "@/lib/regarder";
import { VueRegarder } from "@/components/regarder/vue-regarder";

/** Charge le post, ses voisins et le titre du contexte, puis affiche la vue plein écran. */
export async function VueRegarderServeur({
  id,
  parametres,
  fenetre,
}: {
  id: string;
  parametres: Record<string, string | string[] | undefined>;
  fenetre: boolean;
}) {
  const contexte = lireContexte(parametres);
  const [moi, noms, voisins] = await Promise.all([getMoi(), getNomsSecteurs(), chargerRegarder(id, lireContexte(parametres))]);
  const premier = voisins.post?.auteur;

  const titre =
    contexte.depuis === "profil"
      ? `Projets de ${premier?.prenom ?? ""}`
      : contexte.depuis === "explorer"
        ? `Explorer${contexte.secteur ? ` · ${noms[contexte.secteur] ?? contexte.secteur}` : ""}`
        : `${contexte.onglet === "abonnements" ? "Abonnements" : "Découvrir"}${
            contexte.secteurs.length === 1 ? ` · ${noms[contexte.secteurs[0]] ?? ""}` : contexte.secteurs.length > 1 ? ` · ${contexte.secteurs.length} secteurs` : ""
          }`;
  const i = typeof parametres.i === "string" ? Number(parametres.i) || 0 : 0;

  return (
    <VueRegarder
      initial={voisins}
      contexte={contexte}
      titre={titre}
      moiId={moi?.id ?? null}
      nomsSecteurs={noms}
      fenetre={fenetre}
      fermerVers={moi ? pageDuContexte(contexte, premier?.pseudo) : "/connexion"}
      indexImage={i}
      lectureAuto={moi?.lecture_auto ?? true}
    />
  );
}
