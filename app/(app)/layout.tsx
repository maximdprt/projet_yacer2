import Link from "next/link";
import { getEcoleAdministree, getMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { NavBas } from "@/components/layout/nav-bas";
import { NavGauche } from "@/components/layout/nav-gauche";
import { SourceCompteurs } from "@/components/temps-reel/compteurs";
import { NomSezam } from "@/components/marque";
import { Presence } from "@/components/temps-reel/presence";
import { CONNEXION_ACTIVE } from "@/lib/demo";

/**
 * Gabarit de l'app des membres :
 * - téléphone : barre du bas à 5 onglets (72 px) ;
 * - ordinateur (≥ 1024 px) : navigation verticale à gauche (240 px).
 * Les pages publiques (page entreprise, école) restent lisibles sans compte.
 */
export default async function GabaritApp({ children }: { children: React.ReactNode }) {
  const moi = await getMoi();
  if (!moi) {
    return (
      <div className="min-h-dvh bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white px-4">
          <Link href="/" aria-label="sezam">
            <NomSezam />
          </Link>
          {CONNEXION_ACTIVE && (
            <Link href="/connexion" className="flex h-9 items-center rounded-full bg-noir px-4 text-[13px] font-semibold text-white">
              Se connecter
            </Link>
          )}
        </header>
        <main className="mx-auto max-w-[600px]">{children}</main>
      </div>
    );
  }

  const supabase = await creerClientServeur();
  const [messages, notifs, ecole] = await Promise.all([
    supabase.rpc("nb_non_lus"),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", moi.id).eq("lu", false),
    getEcoleAdministree(moi.id),
  ]);
  const nbMessages = (messages.data as number | null) ?? 0;
  const nbNotifications = notifs.count ?? 0;
  const espace = moi.entreprise_id ? "entreprise" : ecole ? "ecole" : null;

  return (
    <div className="min-h-dvh bg-background">
      <SourceCompteurs moiId={moi.id} messages={nbMessages} notifications={nbNotifications} />
      <Presence moi={{ id: moi.id, afficher_en_ligne: moi.afficher_en_ligne }} />
      <div className="mx-auto flex max-w-[1240px] justify-center lg:gap-6 lg:px-4">
        <NavGauche moi={moi} nbMessages={nbMessages} nbNotifications={nbNotifications} espace={espace} />
        <div className="min-w-0 flex-1 pb-[88px] lg:pb-0">{children}</div>
      </div>
      <NavBas moi={moi} nbMessages={nbMessages} />
    </div>
  );
}
