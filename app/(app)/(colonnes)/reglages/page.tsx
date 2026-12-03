import type { Metadata } from "next";
import Link from "next/link";
import { Download, LogOut, Pencil } from "lucide-react";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { CONNEXION_ACTIVE } from "@/lib/demo";
import { seDeconnecter } from "@/lib/actions/auth";
import { EntetePage } from "@/components/layout/entete-page";
import { ChoixCompteDemo } from "@/components/reglages/choix-compte-demo";
import { Interrupteur } from "@/components/reglages/interrupteurs";
import { SupprimerCompte } from "@/components/reglages/supprimer-compte";

export const metadata: Metadata = { title: "Réglages" };

/** Réglages : compte de démo, lecture, confidentialité, mes données (export, suppression), pages légales. */
export default async function PageReglages() {
  const supabase = await creerClientServeur();
  const [moi, { data: u }] = await Promise.all([exigerMoi(), supabase.auth.getUser()]);

  return (
    <>
      <EntetePage titre="Réglages" retour="/profil" />
      <div className="space-y-3 pb-6 md:space-y-4 md:pt-3">
        {!CONNEXION_ACTIVE && (
          <Section id="compte-demo" titre="Compte de démonstration" aide="Sezam est en démo : pas de connexion. Choisis le point de vue que tu veux essayer.">
            <ChoixCompteDemo actuel={u.user?.email ?? null} />
          </Section>
        )}

        <Section titre="Lecture">
          <Interrupteur
            champ="lecture_auto"
            initial={moi.lecture_auto}
            titre="Lecture automatique des vidéos"
            aide="Les vidéos démarrent sans le son quand elles sont visibles. Jamais si « réduire les animations » est activé."
          />
        </Section>

        <Section titre="Confidentialité">
          <div className="divide-y divide-border">
            <Interrupteur
              champ="visible_recruteurs"
              initial={moi.visible_recruteurs}
              titre="Profil visible des recruteurs"
              aide="Si c'est désactivé, tu n'apparais plus dans la recherche de talents des entreprises."
            />
            <Interrupteur
              champ="afficher_en_ligne"
              initial={moi.afficher_en_ligne}
              titre="Afficher mon statut en ligne"
              aide="Le point noir à côté de ta photo dans la messagerie."
            />
          </div>
          <Link href="/profil/modifier" className="mt-2 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-noir underline underline-offset-4">
            <Pencil className="size-4" aria-hidden /> Modifier mon profil
          </Link>
        </Section>

        <Section titre="Mes données" aide="Tes données sont hébergées dans l'Union européenne. Tu peux les récupérer ou tout effacer à tout moment.">
          <div className="flex flex-wrap gap-2">
            <a
              href="/reglages/export"
              download
              className="flex min-h-11 items-center gap-2 rounded-full bg-noir px-4 text-[14px] font-semibold text-white hover:bg-noir/85"
            >
              <Download className="size-4" aria-hidden /> Exporter mes données (JSON)
            </a>
            <SupprimerCompte />
          </div>
        </Section>

        <Section titre="À propos">
          <ul className="space-y-1 text-[14px]">
            <li>
              <Link href="/comment-ca-marche" className="inline-flex min-h-10 items-center hover:underline">Comment fonctionne le classement des offres</Link>
            </li>
            <li>
              <Link href="/regles" className="inline-flex min-h-10 items-center hover:underline">Règles de la communauté</Link>
            </li>
            <li>
              <Link href="/confidentialite" className="inline-flex min-h-10 items-center hover:underline">Confidentialité et sous-traitants</Link>
            </li>
          </ul>
          {CONNEXION_ACTIVE && (
            <form action={seDeconnecter} className="mt-3">
              <button type="submit" className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-[14px] font-medium hover:border-noir">
                <LogOut className="size-4" aria-hidden /> Se déconnecter
              </button>
            </form>
          )}
        </Section>
      </div>
    </>
  );
}

function Section({ id, titre, aide, children }: { id?: string; titre: string; aide?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 border-y border-border bg-white px-4 py-4 md:rounded-xl md:border">
      <h2 className="text-[16px] font-semibold text-noir">{titre}</h2>
      {aide && <p className="mt-0.5 text-[13px] text-gris-500">{aide}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
