import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus, Users } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { BoutonSuivre } from "@/components/bouton-suivre";
import { cn, nomComplet } from "@/lib/utils";
import type { CouleurBanniere, Statut } from "@/lib/types";

export const metadata: Metadata = { title: "Réseau" };

const COULEUR_BANNIERE: Record<CouleurBanniere, string> = {
  violet: "bg-violet-clair",
  corail: "bg-corail-clair",
  vert: "bg-vert-clair",
  ambre: "bg-ambre-clair",
  rose: "bg-rose-clair",
};

type Membre = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  github_pseudo: string | null;
  statut: Statut;
  pro_verifie: boolean;
  recrute?: boolean;
  poste?: string | null;
  banniere_couleur: CouleurBanniere;
  raison?: string;
};

const COLONNES = "id, pseudo, prenom, nom, titre, github_pseudo, statut, pro_verifie, recrute, poste, banniere_couleur";

const ONGLETS = [
  { v: "suggestions", l: "Suggestions" },
  { v: "abonnes", l: "Abonnés" },
  { v: "abonnements", l: "Abonnements" },
] as const;

/**
 * Réseau (comme « Mon réseau » sur LinkedIn) : abonnés, abonnements et suggestions
 * en grille de cartes. Les suggestions suivent des règles simples et fixes :
 * même école, a commenté les mêmes projets, même domaine (aucune IA).
 */
export default async function PageReseau({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const { vue: vueBrute } = await searchParams;
  const vue = ONGLETS.some((o) => o.v === vueBrute) ? (vueBrute as (typeof ONGLETS)[number]["v"]) : "suggestions";
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  const [abonnesRes, abonnementsRes] = await Promise.all([
    supabase.from("abonnements").select("suiveur_id").eq("suivi_id", moi.id),
    supabase.from("abonnements").select("suivi_id").eq("suiveur_id", moi.id),
  ]);
  const idsAbonnes = (abonnesRes.data ?? []).map((a) => a.suiveur_id as string);
  const idsAbonnements = (abonnementsRes.data ?? []).map((a) => a.suivi_id as string);
  const suivis = new Set(idsAbonnements);

  let membres: Membre[] = [];
  if (vue === "suggestions") {
    const { data } = await supabase.rpc("suggestions_reseau", { p_limite: 12 });
    membres = (data ?? []) as Membre[];
  } else {
    const ids = vue === "abonnes" ? idsAbonnes : idsAbonnements;
    if (ids.length > 0) {
      const { data } = await supabase.from("profils").select(COLONNES).in("id", ids).order("prenom");
      membres = (data ?? []) as Membre[];
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[225px_minmax(0,1fr)]">
      <aside aria-label="Gérer mon réseau">
        <Card className="py-2 text-sm">
          <h1 className="px-4 py-2 text-base font-medium">Gérer mon réseau</h1>
          <nav aria-label="Sections du réseau">
            {ONGLETS.map((o) => {
              const nombre = o.v === "abonnes" ? idsAbonnes.length : o.v === "abonnements" ? idsAbonnements.length : null;
              return (
                <Link
                  key={o.v}
                  href={`/reseau?vue=${o.v}`}
                  aria-current={vue === o.v ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between border-l-4 px-4 py-2 hover:bg-fond",
                    vue === o.v ? "border-vert font-medium text-vert-texte" : "border-transparent text-texte-doux",
                  )}
                >
                  {o.l}
                  {nombre !== null && <span>{nombre}</span>}
                </Link>
              );
            })}
          </nav>
        </Card>
      </aside>

      <section aria-labelledby="titre-reseau" className="min-w-0">
        <Card className="rounded-none border-x-0 p-4 sm:rounded-[16px] sm:border-x">
          <h2 id="titre-reseau" className="text-base font-medium">
            {vue === "suggestions" && "Personnes que vous pourriez connaître"}
            {vue === "abonnes" && `Vos abonnés (${idsAbonnes.length})`}
            {vue === "abonnements" && `Vos abonnements (${idsAbonnements.length})`}
          </h2>
          {vue === "suggestions" && (
            <p className="mt-0.5 text-xs text-texte-doux">
              Règles simples et fixes : même école, a commenté les mêmes projets que vous, ou même domaine.
            </p>
          )}

          {membres.length === 0 ? (
            <div className="space-y-2 py-10 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-vert-clair text-vert" aria-hidden>
                {vue === "suggestions" ? <UserPlus className="h-7 w-7" /> : <Users className="h-7 w-7" />}
              </span>
              <p className="text-sm text-texte-doux">
                {vue === "suggestions" && "Renseigne ton école et tes domaines, ou commente des projets, pour voir des suggestions."}
                {vue === "abonnes" && "Personne ne te suit encore. Publie un projet pour te faire connaître."}
                {vue === "abonnements" && "Tu ne suis personne pour l'instant. Commence par les suggestions."}
              </p>
            </div>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {membres.map((m) => (
                <li key={m.id}>
                  <Card className="flex h-full flex-col overflow-hidden text-center">
                    <div className={cn("h-14", COULEUR_BANNIERE[m.banniere_couleur] ?? "bg-violet-clair")} aria-hidden />
                    <div className="-mt-9 flex flex-1 flex-col items-center px-3 pb-3">
                      <Link href={`/in/${m.pseudo}`} aria-label={`Profil de ${nomComplet(m)}`}>
                        <Avatar prenom={m.prenom} nom={m.nom} githubPseudo={m.github_pseudo} statut={m.statut} taille="lg" />
                      </Link>
                      <Link href={`/in/${m.pseudo}`} className="mt-2 font-medium hover:underline">
                        {nomComplet(m)}
                      </Link>
                      <p className="line-clamp-2 min-h-8 text-xs text-texte-doux">{m.titre ?? ""}</p>
                      <div className="mt-1">
                        <BadgesMembre membre={{ statut: m.statut, pro_verifie: m.pro_verifie, recrute: !!m.recrute, poste: m.poste ?? null }} />
                      </div>
                      {m.raison && <p className="mt-1 text-[11px] text-texte-doux">{m.raison}</p>}
                      <div className="mt-auto w-full pt-3">
                        <BoutonSuivre
                          suiviId={m.id}
                          suitDeja={suivis.has(m.id)}
                          connecte
                          className="w-full justify-center border border-violet"
                        />
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
