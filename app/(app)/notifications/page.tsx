import type { Metadata } from "next";
import Link from "next/link";
import { Settings } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { decrireNotification, ONGLETS_NOTIFICATIONS, type OngletNotifications } from "@/lib/notifications";
import { Card } from "@/components/ui/card";
import { BoutonToutLu, ChoixAnnonce, ElementNotification } from "@/components/notifications/element-notification";
import { cn } from "@/lib/utils";
import type { Notification } from "@/lib/types";

export const metadata: Metadata = { title: "Notifications" };

type Props = { searchParams: Promise<{ onglet?: string }> };

/**
 * Notifications façon LinkedIn : onglets en pilules (Tout, Mes projets, Recommandations),
 * non lues sur fond légèrement teinté, « Gérer mes e-mails » à gauche.
 */
export default async function PageNotifications({ searchParams }: Props) {
  const moi = await exigerProfil();
  const { onglet } = await searchParams;
  const ongletActif: OngletNotifications =
    ONGLETS_NOTIFICATIONS.find((o) => o.valeur === onglet)?.valeur ?? "tout";
  const types = ONGLETS_NOTIFICATIONS.find((o) => o.valeur === ongletActif)?.types ?? null;

  const supabase = await creerClientServeur();
  let requete = supabase
    .from("notifications")
    .select("*")
    .eq("profil_id", moi.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (types) requete = requete.in("type", [...types]);
  const [{ data }, { count: nonLuesTotal }] = await Promise.all([
    requete,
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", moi.id).eq("lu", false),
  ]);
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

  return (
    <div className="grid gap-6 lg:grid-cols-[225px_1fr_300px]">
      {/* Colonne de gauche : gérer ses notifications */}
      <aside className="hidden lg:block">
        <Card className="p-4">
          <p className="font-medium">Gérer vos notifications</p>
          <Link href="/reglages#emails" className="mt-2 inline-flex items-center gap-1 text-sm text-violet-texte hover:underline">
            <Settings className="h-4 w-4" aria-hidden />
            Voir les réglages
          </Link>
        </Card>
      </aside>

      <div className="min-w-0 space-y-2">
        {/* Onglets en pilules */}
        <Card className="flex flex-wrap items-center gap-2 px-4 py-3">
          <nav aria-label="Filtrer les notifications" className="flex flex-wrap gap-2">
            {ONGLETS_NOTIFICATIONS.map((o) => (
              <Link
                key={o.valeur}
                href={o.valeur === "tout" ? "/notifications" : `/notifications?onglet=${o.valeur}`}
                aria-current={ongletActif === o.valeur ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                  ongletActif === o.valeur
                    ? "border-vert bg-vert text-white"
                    : "border-bordure text-texte-doux hover:border-texte hover:text-texte",
                )}
              >
                {o.libelle}
              </Link>
            ))}
          </nav>
          <div className="ml-auto">
            <BoutonToutLu desactive={(nonLuesTotal ?? 0) === 0} />
          </div>
        </Card>

        <Card className="overflow-hidden">
          <h1 className="sr-only">Notifications</h1>
          {notifications.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-3xl" aria-hidden>🔔</p>
              <p className="mt-2 font-medium">Rien de neuf pour l&apos;instant</p>
              <p className="mt-1 text-sm text-texte-doux">
                Les conseils sur tes projets, les recommandations et les échanges apparaîtront ici.
              </p>
            </div>
          ) : (
            <ul>
              {notifications.map((n) => {
                const { texte, lien } = decrireNotification(n);
                const preuveId = n.type === "preuve_validee" ? (n.donnees.preuve_id as string | undefined) : undefined;
                return (
                  <ElementNotification key={n.id} id={n.id} type={n.type} texte={texte} lien={lien} lu={n.lu} creeLe={n.created_at}>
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

      {/* Colonne de droite */}
      <aside className="hidden lg:block">
        <Card className="p-4 text-sm text-texte-doux">
          <p className="font-medium text-texte">Les e-mails</p>
          <p className="mt-1">
            Tu reçois un e-mail seulement pour les événements que tu as choisis. Un message ne déclenche un e-mail que si tu
            n&apos;es pas en ligne, au plus une fois par heure et par conversation.
          </p>
        </Card>
      </aside>
    </div>
  );
}
