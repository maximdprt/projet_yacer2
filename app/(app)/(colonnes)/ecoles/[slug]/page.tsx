import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { EntetePage } from "@/components/layout/entete-page";
import { Avatar } from "@/components/avatar";
import { LigneTalent } from "@/components/explorer/listes";
import { COLONNES_AUTEUR, type Auteur, type Ecole } from "@/lib/types";

type Parametres = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametres): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("ecoles").select("nom").eq("slug", slug).maybeSingle();
  return { title: data?.nom ?? "École" };
}

/** Page publique d'une école : présentation, formations et élèves vérifiés par l'école. */
export default async function PageEcole({ params }: Parametres) {
  const { slug } = await params;
  const supabase = await creerClientServeur();
  // Jamais code_invitation : la colonne n'est d'ailleurs pas lisible publiquement.
  const { data } = await supabase.from("ecoles").select("id, slug, nom, ville, logo_url, description, formations, demo").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const ecole = data as Ecole;

  const { data: eleves, count } = await supabase
    .from("profils")
    .select(COLONNES_AUTEUR, { count: "exact" })
    .eq("ecole_id", ecole.id)
    .eq("eleve_verifie", true)
    .order("nb_recos", { ascending: false })
    .limit(30);
  const liste = (eleves as unknown as Auteur[] | null) ?? [];
  const total = count ?? liste.length;

  return (
    <>
      <EntetePage titre={ecole.nom} retour="/explorer?onglet=ecoles" />

      <section className="bg-white p-4 md:mt-3 md:rounded-xl md:border md:border-border lg:mt-0">
        <div className="flex items-center gap-4">
          <Avatar profil={{ id: ecole.id, nom: ecole.nom, logo_url: ecole.logo_url }} taille={72} carre />
          <div className="min-w-0">
            <h2 className="text-[22px] font-semibold leading-tight tracking-tight">{ecole.nom}</h2>
            {ecole.ville && (
              <p className="mt-1 flex items-center gap-1 text-[13px] text-gris-500">
                <MapPin className="size-3.5" aria-hidden /> {ecole.ville}
              </p>
            )}
            <p className="mt-0.5 text-[13px] text-gris-600">
              {total} élève{total > 1 ? "s" : ""} vérifié{total > 1 ? "s" : ""}
            </p>
          </div>
        </div>
        {ecole.description && <p className="mt-4 whitespace-pre-wrap text-[14.5px] leading-relaxed">{ecole.description}</p>}
        {ecole.formations.length > 0 && (
          <>
            <h3 className="mt-4 text-[13px] font-medium text-gris-600">Formations</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {ecole.formations.map((f) => (
                <li key={f} className="rounded-full border border-border bg-gris-50 px-3 py-1 text-[13px]">
                  {f}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="mt-2 bg-white md:mt-3 md:rounded-xl md:border md:border-border">
        <h2 className="px-4 pb-1 pt-4 text-[16px] font-semibold">Élèves vérifiés</h2>
        {liste.length ? (
          <ul className="divide-y divide-border pb-2">{liste.map((t) => <LigneTalent key={t.id} talent={t} />)}</ul>
        ) : (
          <p className="px-4 pb-6 pt-2 text-[14px] text-gris-500">
            Pas encore d&apos;élève vérifié. Les élèves rejoignent l&apos;école par le lien d&apos;invitation de leur école.
          </p>
        )}
        {total > liste.length && (
          <p className="px-4 pb-4 text-[13px] text-gris-500">
            Et {total - liste.length} autre{total - liste.length > 1 ? "s" : ""}.{" "}
            <Link href="/explorer?onglet=talents" className="underline underline-offset-4">
              Explorer les talents
            </Link>
          </p>
        )}
      </section>
    </>
  );
}
