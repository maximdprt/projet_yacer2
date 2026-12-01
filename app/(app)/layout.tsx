import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { BarreHaut } from "@/components/layout/barre-haut";
import { BarreOngletsMobile } from "@/components/layout/barre-onglets-mobile";
import { PanneauMessagerie } from "@/components/messagerie/panneau-ancre";
import { marquerActivite } from "@/lib/actions/session";

/**
 * Mise en page de l'espace connecté, comme LinkedIn :
 * barre du haut, contenu, panneau « Messagerie » ancré en bas à droite (ordinateur),
 * barre d'onglets en bas (mobile). Met à jour la dernière activité du membre.
 */
export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const moi = await exigerProfil();
  await marquerActivite();
  const supabase = await creerClientServeur();
  const [notifs, messages] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", moi.id).eq("lu", false),
    supabase.rpc("nb_conversations_non_lues"),
  ]);
  return (
    <>
      <BarreHaut moi={moi} />
      <main id="contenu" className="mx-auto max-w-[1128px] px-0 pb-24 pt-6 sm:px-4 md:pb-10">
        {children}
      </main>
      <PanneauMessagerie moi={moi} />
      <BarreOngletsMobile notifications={notifs.count ?? 0} messages={(messages.data as number | null) ?? 0} />
    </>
  );
}
