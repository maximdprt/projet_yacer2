import type { Metadata } from "next";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { FormulaireProjet } from "@/components/projets/formulaire-projet";
import type { Onglet } from "@/lib/types";

export const metadata: Metadata = { title: "Publier un projet" };

/** Publier un projet : un post est toujours un projet, avec son lien GitHub. */
export default async function PagePublier() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();
  const { data: onglets } = await supabase
    .from("onglets")
    .select("id, profil_id, nom, ordre")
    .eq("profil_id", moi.id)
    .order("ordre");

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <div>
        <h1 className="text-xl font-medium">Publier un projet</h1>
        <p className="text-sm text-texte-doux">
          Des pros en poste vont le relire et te conseiller. Dis-leur clairement ce que tu as fait et ce que tu veux faire relire.
        </p>
      </div>
      <FormulaireProjet onglets={(onglets ?? []) as Onglet[]} />
    </div>
  );
}
