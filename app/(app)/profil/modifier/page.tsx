import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { FormulaireProfil } from "@/components/profil/formulaire-profil";
import { GestionOnglets } from "@/components/profil/gestion-onglets";
import { GestionExperiences } from "@/components/profil/gestion-experiences";
import { GestionFormations } from "@/components/profil/gestion-formations";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Experience, Formation, Onglet } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier mon profil" };

/**
 * Édition du profil (identité, infos, compétences, liens, CV, recherche ou poste,
 * « Je recrute »), des onglets de projets, des expériences tech et des formations.
 * Chaque bloc a une ancre, utilisée par les crayons du profil public.
 */
export default async function PageEditionProfil() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  const [entreprise, onglets, experiences, formations] = await Promise.all([
    moi.entreprise_id ? supabase.from("entreprises").select("nom").eq("id", moi.entreprise_id).maybeSingle() : null,
    supabase.from("onglets").select("*").eq("profil_id", moi.id).order("ordre").order("created_at"),
    supabase.from("experiences").select("*").eq("profil_id", moi.id).order("debut", { ascending: false }),
    supabase.from("formations").select("*").eq("profil_id", moi.id).order("debut", { ascending: false, nullsFirst: false }),
  ]);

  return (
    <div className="mx-auto max-w-[760px] space-y-4 px-4 sm:px-0">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium">Modifier mon profil</h1>
        <Link href={`/in/${moi.pseudo}`} className="inline-flex items-center gap-1 text-sm text-violet-texte underline">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Voir mon profil
        </Link>
      </div>

      <FormulaireProfil moi={moi} entrepriseNom={(entreprise?.data?.nom as string | undefined) ?? null} />

      <Card id="onglets" className="scroll-mt-20 space-y-3 p-6">
        <h2 className="text-xl font-medium">Onglets de mes projets</h2>
        <p className="text-sm text-texte-doux">Range tes projets comme tu veux. Chaque projet va dans un seul onglet, ou dans « Tous ».</p>
        <GestionOnglets onglets={(onglets.data ?? []) as Onglet[]} />
      </Card>

      <Card id="experiences" className="scroll-mt-20 space-y-3 p-6">
        <h2 className="text-xl font-medium">Expérience tech</h2>
        <p className="text-sm text-texte-doux">Uniquement les expériences liées à la tech : alternance, stage, hackathon, projet associatif…</p>
        <GestionExperiences experiences={(experiences.data ?? []) as Experience[]} />
      </Card>

      <Card id="formations" className="scroll-mt-20 space-y-3 p-6">
        <h2 className="text-xl font-medium">Formation</h2>
        <GestionFormations formations={(formations.data ?? []) as Formation[]} />
      </Card>

      <p className="text-sm text-texte-doux">
        Visibilité, statut en ligne, e-mails, export et suppression du compte :{" "}
        <Link href="/reglages" className="text-violet-texte underline">
          réglages
        </Link>
        .
      </p>
    </div>
  );
}
