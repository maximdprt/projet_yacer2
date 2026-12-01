import type { Metadata } from "next";
import Link from "next/link";
import { getEspaceEntreprise } from "@/lib/entreprise";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { Avatar } from "@/components/avatar";
import { BadgeRecruteur } from "@/components/badges";
import { TitreEspace } from "@/components/entreprise/pastilles-entreprise";
import { BoutonRetirerRecruteur } from "@/components/entreprise/boutons-entreprise";
import { InviterRecruteur } from "@/components/entreprise/inviter-recruteur";

export const metadata: Metadata = { title: "Recruteurs" };

type Recruteur = { id: string; pseudo: string; prenom: string; nom: string; avatar_url: string | null; titre: string | null };

/** Les recruteurs rattachés à la page entreprise ; un recruteur en invite d'autres par e-mail. */
export default async function PageRecruteurs() {
  const espace = await getEspaceEntreprise();
  if (!espace) return null;
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("profils")
    .select("id, pseudo, prenom, nom, avatar_url, titre")
    .eq("entreprise_id", espace.entreprise.id)
    .order("prenom");
  const recruteurs = (data as Recruteur[]) ?? [];

  return (
    <>
      <TitreEspace titre="Recruteurs" description={`Les membres qui publient les offres et traitent les candidatures de ${espace.entreprise.nom}.`} />
      <section className="mb-5 max-w-[720px] rounded-2xl border border-border bg-white p-5">
        <h2 className="text-[15px] font-semibold">Inviter un recruteur</h2>
        <p className="mb-3 mt-1 text-[13px] text-gris-500">La personne doit déjà avoir un compte Sezam. Elle devient recruteur dès l&apos;invitation.</p>
        <InviterRecruteur />
      </section>
      <ul className="max-w-[720px] divide-y divide-border rounded-2xl border border-border bg-white">
        {recruteurs.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-4 py-3">
            <Link href={`/in/${r.pseudo}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar profil={r} taille={40} />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[14px] font-semibold">
                  <span className="truncate">
                    {r.prenom} {r.nom}
                  </span>
                  <BadgeRecruteur />
                  {r.id === espace.moi.id && <span className="text-[12px] font-normal text-gris-500">(vous)</span>}
                </span>
                <span className="block truncate text-[12px] text-gris-500">{r.titre}</span>
              </span>
            </Link>
            {r.id !== espace.moi.id && <BoutonRetirerRecruteur profilId={r.id} nom={`${r.prenom} ${r.nom}`} />}
          </li>
        ))}
      </ul>
    </>
  );
}
