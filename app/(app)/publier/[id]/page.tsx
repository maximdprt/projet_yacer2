import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { FormulaireProjet } from "@/components/projets/formulaire-projet";
import type { Onglet, Projet } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier un projet" };

/** Modifier un projet (auteur seulement). Le résumé IA n'est recalculé que si le lien GitHub change. */
export default async function PageModifierProjet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  const { data: projet } = await supabase.from("projets").select("*").eq("id", id).maybeSingle();
  if (!projet || projet.auteur_id !== moi.id) notFound();

  const { data: onglets } = await supabase
    .from("onglets")
    .select("id, profil_id, nom, ordre")
    .eq("profil_id", moi.id)
    .order("ordre");

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <div>
        <h1 className="text-xl font-medium">Modifier le projet</h1>
        <p className="text-sm text-texte-doux">Le résumé IA n&apos;est recalculé que si tu changes le lien GitHub.</p>
      </div>
      <FormulaireProjet projet={projet as Projet} onglets={(onglets ?? []) as Onglet[]} />
    </div>
  );
}
