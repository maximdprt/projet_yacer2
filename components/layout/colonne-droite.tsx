import Link from "next/link";
import { Eye, UserSearch } from "lucide-react";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { Avatar } from "@/components/avatar";
import { CleReco, NomAvecBadges } from "@/components/badges";
import { ProgressionEtoile } from "@/components/progression-etoile";
import { BoutonSuivre } from "@/components/post/bouton-suivre";
import { COLONNES_AUTEUR, type Auteur, type Profil } from "@/lib/types";

/**
 * Colonne de droite de la version ordinateur (320 px, section 8) : carte de mon profil
 * (recommandations, barre orange, recruteurs intéressés, vues), entreprises qui recrutent,
 * et profils à découvrir.
 */
export async function ColonneDroite({ moi }: { moi: Profil }) {
  const supabase = await creerClientServeur();
  const { data: suivis } = await supabase.from("abonnements").select("suivi_id").eq("suiveur_id", moi.id);
  const exclus = [moi.id, ...(suivis ?? []).map((s) => s.suivi_id)];
  let requeteDecouvrir = supabase
    .from("profils")
    .select(COLONNES_AUTEUR)
    .eq("type", "membre")
    .not("id", "in", `(${exclus.join(",")})`)
    .order("nb_recos", { ascending: false })
    .limit(4);
  if (moi.secteurs.length) requeteDecouvrir = requeteDecouvrir.overlaps("secteurs", moi.secteurs);

  const [stats, entreprises, decouvrir] = await Promise.all([
    supabase.rpc("stats_profil_moi"),
    supabase.rpc("entreprises_qui_recrutent", { limite: 4 }),
    requeteDecouvrir,
  ]);
  const s = (stats.data as { vues_30j: number; recruteurs_interesses: number }[] | null)?.[0];

  return (
    <aside className="sticky top-0 hidden h-dvh w-[320px] shrink-0 space-y-4 overflow-y-auto py-6 sans-barre xl:block">
      <section className="rounded-xl border border-border bg-white p-4">
        <Link href="/profil" className="flex items-center gap-3">
          <Avatar profil={moi} taille={48} />
          <div className="min-w-0">
            <NomAvecBadges prenom={moi.prenom} nom={moi.nom} verifie={moi.eleve_verifie} etoile={moi.etoile} className="text-[15px] font-semibold" />
            <p className="truncate font-mono text-[12px] text-gris-500">@{moi.pseudo}</p>
          </div>
        </Link>
        <p className="mt-4 flex items-center gap-1.5 text-[14px]">
          <CleReco />
          <strong>{moi.nb_recos.toLocaleString("fr-FR")}</strong> recommandations
        </p>
        <div className="mt-2">
          <ProgressionEtoile nbRecos={moi.nb_recos} etoile={moi.etoile} compact />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3 text-[13px]">
          <div>
            <dt className="flex items-center gap-1 text-gris-500">
              <UserSearch className="size-3.5" aria-hidden /> Recruteurs intéressés
            </dt>
            <dd className="text-[18px] font-semibold">{s?.recruteurs_interesses ?? 0}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-gris-500">
              <Eye className="size-3.5" aria-hidden /> Vues du profil
            </dt>
            <dd className="text-[18px] font-semibold">{s?.vues_30j ?? 0}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-white p-4">
        <h2 className="text-[15px] font-semibold">Entreprises qui recrutent</h2>
        <ul className="mt-3 space-y-3">
          {((entreprises.data as { id: string; slug: string; nom: string; logo_url: string | null; nb_offres: number; villes: string[] }[] | null) ?? []).map((e) => (
            <li key={e.id}>
              <Link href={`/e/${e.slug}`} className="flex items-center gap-3">
                <Avatar profil={{ id: e.id, nom: e.nom, logo_url: e.logo_url }} taille={36} carre />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium">{e.nom}</span>
                  <span className="block truncate text-[12px] text-gris-500">
                    {e.nb_offres} offre{e.nb_offres > 1 ? "s" : ""} · {e.villes.join(", ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/opportunites?onglet=toutes" className="mt-3 inline-block text-[13px] font-medium text-noir underline underline-offset-4">
          Voir les offres
        </Link>
      </section>

      {(decouvrir.data ?? []).length > 0 && (
        <section className="rounded-xl border border-border bg-white p-4">
          <h2 className="text-[15px] font-semibold">À découvrir</h2>
          <ul className="mt-3 space-y-3">
            {((decouvrir.data as unknown as Auteur[]) ?? []).map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Link href={`/in/${p.pseudo}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar profil={p} taille={36} />
                  <span className="min-w-0">
                    <NomAvecBadges prenom={p.prenom} nom={p.nom} verifie={p.eleve_verifie} etoile={p.etoile} className="text-[14px] font-medium" />
                    <span className="block truncate text-[12px] text-gris-500">{p.titre}</span>
                  </span>
                </Link>
                <BoutonSuivre cibleId={p.id} abonne={false} compact />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="px-1 text-[12px] leading-relaxed text-gris-400">
        <Link href="/comment-ca-marche" className="hover:underline">Comment ça marche</Link> ·{" "}
        <Link href="/regles" className="hover:underline">Règles</Link> ·{" "}
        <Link href="/confidentialite" className="hover:underline">Confidentialité</Link>
        <br />
        sezam · gratuit pour les candidats · sans IA
      </p>
    </aside>
  );
}
