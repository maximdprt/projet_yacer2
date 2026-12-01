import type { Metadata } from "next";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { PageTexte } from "@/components/page-texte";

export const metadata: Metadata = { title: "Comment ça marche" };

type Poids = { cle: string; valeur: number; libelle: string; ordre: number };

/**
 * Méthode de classement publiée (section 6 et section 11 : AI Act, non-discrimination).
 * Les poids sont lus dans la table reglages_classement : ce qui est affiché est ce qui est appliqué.
 */
export default async function PageCommentCaMarche() {
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("reglages_classement").select("cle, valeur, libelle, ordre").order("ordre");
  const poids = ((data as Poids[]) ?? []).filter((p) => p.cle !== "recos_plafond");
  const plafond = (data as Poids[] | null)?.find((p) => p.cle === "recos_plafond")?.valeur ?? 1000;

  return (
    <PageTexte
      titre="Comment ça marche"
      intro="Sur Sezam, aucune intelligence artificielle ne trie personne. Les offres « Faites pour moi », l'ordre des candidatures côté entreprise et la recherche de talents suivent les mêmes règles fixes, écrites ici."
    >
      <section>
        <h2>1. Deux filtres éliminatoires</h2>
        <ul>
          <li>Le type de contrat ne correspond pas à ce que tu cherches (alternance, stage ou CDI).</li>
          <li>
            La distance dépasse ta mobilité, sauf si l&apos;offre est en télétravail ou si sa région fait partie des régions que tu acceptes.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Des points, de 0 à 100</h2>
        <div className="overflow-hidden rounded-xl border border-border bg-white">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-gris-50 text-[13px] text-gris-500">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Critère</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {poids.map((p) => (
                <tr key={p.cle}>
                  <td className="px-4 py-2.5">{p.libelle}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{p.cle === "secteur_voisin" ? `${p.valeur} (au lieu de 30)` : p.valeur}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4">
          <li>Distance : tous les points au centre de ta zone, puis de moins en moins jusqu&apos;à 0 à la limite de ton rayon de mobilité.</li>
          <li>
            Recommandations dans le secteur : <span className="font-mono text-[13.5px]">20 × min(1, log10(1 + n) / 3)</span>. Le plafond est atteint vers{" "}
            {plafond.toLocaleString("fr-FR")} recommandations.
          </li>
          <li>Activité récente : un post, un commentaire ou une connexion depuis moins de 30 jours.</li>
          <li>La distance est calculée entre les centres des communes (formule de haversine), jamais à partir d&apos;une adresse.</li>
        </ul>
      </section>

      <section>
        <h2>3. Ce qui n&apos;est jamais utilisé</h2>
        <p>
          L&apos;âge, le genre, la photo, la nationalité, l&apos;adresse exacte, ni aucune donnée sensible. Seuls des critères professionnels comptent (articles
          L1132-1 et L1221-6 à 9 du Code du travail).
        </p>
      </section>

      <section>
        <h2>4. Ce que tu vois</h2>
        <p>
          Chaque offre affiche ses raisons sous forme de pastilles (« Cybersécurité », « 12 km », « Alternance », « Dispo janvier »). Le score chiffré n&apos;est
          jamais montré aux étudiants.
        </p>
      </section>

      <section>
        <h2>5. Le recruteur décide toujours seul</h2>
        <p>
          Le classement aide à lire les candidatures, il ne refuse et ne sélectionne personne. Côté entreprise, la liste porte la mention « Ordre calculé avec
          des règles publiques. C&apos;est vous qui décidez. »
        </p>
      </section>

      <section>
        <h2>6. Les recommandations</h2>
        <ul>
          <li>Une recommandation par personne et par profil ; on ne peut pas se recommander soi-même.</li>
          <li>Elle compte dans le secteur du post depuis lequel elle est faite, ou dans le secteur principal du profil.</li>
          <li>Elle ne compte que si son auteur a un compte actif (profil complété et 7 jours d&apos;ancienneté, ou au moins un post).</li>
          <li>20 recommandations par jour au maximum, et on peut retirer une recommandation donnée.</li>
          <li>À 1 000 recommandations, une étoile Sezam apparaît à côté du nom.</li>
        </ul>
      </section>
    </PageTexte>
  );
}
