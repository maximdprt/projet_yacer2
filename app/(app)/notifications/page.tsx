import type { Metadata } from "next";
import Link from "next/link";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { decrireNotification } from "@/lib/notifications";
import { Card } from "@/components/ui/card";
import { BoutonToutLu, ChoixAnnonce, ElementNotification } from "@/components/notifications/element-notification";
import type { Notification } from "@/lib/types";

export const metadata: Metadata = { title: "Notifications" };

/** Notifications dans l'app (les 50 plus récentes). */
export default async function PageNotifications() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("profil_id", moi.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const notifications = (data ?? []) as Notification[];

  // État actuel de l'annonce pour les alternances validées (RLS : l'élève lit ses preuves).
  const idsPreuves = notifications
    .filter((n) => n.type === "preuve_validee" && typeof n.donnees.preuve_id === "string")
    .map((n) => n.donnees.preuve_id as string);
  const annonces = new Map<string, boolean>();
  if (idsPreuves.length) {
    const { data: preuves } = await supabase.from("preuves").select("id, annonce_acceptee").in("id", idsPreuves);
    for (const p of preuves ?? []) annonces.set(p.id as string, Boolean(p.annonce_acceptee));
  }

  const nonLues = notifications.filter((n) => !n.lu).length;

  return (
    <div className="mx-auto max-w-[680px]">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-bordure px-4 py-3">
          <h1 className="text-base font-medium">Notifications</h1>
          <div className="flex items-center gap-2">
            <Link href="/reglages" className="text-sm text-violet-texte hover:underline">
              Gérer mes e-mails
            </Link>
            <BoutonToutLu desactive={nonLues === 0} />
          </div>
        </div>
        {notifications.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-texte-doux">
            Rien de neuf pour l&apos;instant. Les conseils, les portes ouvertes et les messages apparaîtront ici.
          </p>
        ) : (
          <ul>
            {notifications.map((n) => {
              const { texte, lien } = decrireNotification(n);
              const preuveId = n.type === "preuve_validee" ? (n.donnees.preuve_id as string | undefined) : undefined;
              return (
                <ElementNotification key={n.id} id={n.id} texte={texte} lien={lien} lu={n.lu} creeLe={n.created_at}>
                  {preuveId && annonces.has(preuveId) && (
                    <ChoixAnnonce preuveId={preuveId} accepteeInitiale={annonces.get(preuveId) ?? false} />
                  )}
                </ElementNotification>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
