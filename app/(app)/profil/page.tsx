import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { FormulaireProfil } from "@/components/profil/formulaire-profil";
import { GestionOnglets } from "@/components/profil/gestion-onglets";
import { GestionExperiences } from "@/components/profil/gestion-experiences";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Experience, Onglet } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier mon profil" };

/** Édition du profil, des onglets de projets et des expériences tech. */
export default async function PageEditionProfil() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  const [entreprise, onglets, experiences] = await Promise.all([
    moi.entreprise_id ? supabase.from("entreprises").select("nom").eq("id", moi.entreprise_id).maybeSingle() : null,
    supabase.from("onglets").select("*").eq("profil_id", moi.id).order("ordre").order("created_at"),
    supabase.from("experiences").select("*").eq("profil_id", moi.id).order("debut", { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium">Modifier mon profil</h1>
        <Link href={`/u/${moi.pseudo}`} className="text-sm text-violet-texte underline">
          Voir mon profil public
        </Link>
      </div>

      <FormulaireProfil moi={moi} entrepriseNom={(entreprise?.data?.nom as string | undefined) ?? null} />

      <Card className="space-y-3 p-5">
        <h2 className="text-lg font-medium">Onglets de mes projets</h2>
        <p className="text-sm text-texte-doux">Range tes projets comme tu veux. Chaque projet va dans un seul onglet, ou dans « Tous ».</p>
        <GestionOnglets onglets={(onglets.data ?? []) as Onglet[]} />
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="text-lg font-medium">Expériences tech</h2>
        <p className="text-sm text-texte-doux">Uniquement les expériences liées à la tech : alternance, stage, hackathon, projet associatif…</p>
        <GestionExperiences experiences={(experiences.data ?? []) as Experience[]} />
      </Card>

      <p className="text-sm text-texte-doux">
        Visibilité, e-mails, export et suppression du compte :{" "}
        <Link href="/reglages" className="text-violet-texte underline">
          réglages
        </Link>
        .
      </p>
    </div>
  );
}
