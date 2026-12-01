import type { Metadata } from "next";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { EntetePage } from "@/components/layout/entete-page";
import { OngletsCapsule } from "@/components/onglets-capsule";
import { ListeNotifications } from "@/components/notifications/liste-notifications";
import { COLONNES_NOTIFICATION, TYPES_ONGLET, type Notification } from "@/components/notifications/textes";
import { COLONNES_AUTEUR, type Auteur } from "@/lib/types";

export const metadata: Metadata = { title: "Notifications" };

type Onglet = "tout" | "recommandations" | "candidatures";

/** Notifications (section 5.9) : onglets centrés Tout | Recommandations | Candidatures, en temps réel. */
export default async function PageNotifications({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const moi = await exigerMoi();
  const { onglet: brut } = await searchParams;
  const onglet: Onglet = brut === "recommandations" || brut === "candidatures" ? brut : "tout";
  const types = onglet === "tout" ? null : TYPES_ONGLET[onglet];

  const supabase = await creerClientServeur();
  let requete = supabase.from("notifications").select(COLONNES_NOTIFICATION).eq("profil_id", moi.id).order("created_at", { ascending: false }).limit(60);
  if (types) requete = requete.in("type", types);
  const [{ data }, recos, candidatures] = await Promise.all([
    requete,
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", moi.id).eq("lu", false).in("type", TYPES_ONGLET.recommandations),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profil_id", moi.id).eq("lu", false).in("type", TYPES_ONGLET.candidatures),
  ]);
  const brutes = (data ?? []) as Omit<Notification, "acteur">[];

  // Les auteurs des notifications (colonnes publiques seulement).
  const ids = [...new Set(brutes.map((n) => n.acteur_id).filter((x): x is string => !!x))];
  const { data: acteurs } = ids.length ? await supabase.from("profils").select(COLONNES_AUTEUR).in("id", ids) : { data: [] };
  const parId = new Map(((acteurs ?? []) as unknown as Auteur[]).map((a) => [a.id, a]));
  const notifications: Notification[] = brutes.map((n) => ({ ...n, acteur: n.acteur_id ? (parId.get(n.acteur_id) ?? null) : null }));

  return (
    <>
      <EntetePage titre="Notifications" retour="/accueil" className="lg:hidden" />
      <div className="bg-white px-4 py-3 md:mb-3 md:rounded-xl md:border md:border-border">
        <h1 className="mb-3 hidden text-[18px] font-semibold lg:block">Notifications</h1>
        <OngletsCapsule
          onglets={[
            { href: "/notifications", libelle: "Tout", actif: onglet === "tout" },
            { href: "/notifications?onglet=recommandations", libelle: "Recommandations", actif: onglet === "recommandations", pastille: recos.count ?? 0 },
            { href: "/notifications?onglet=candidatures", libelle: "Candidatures", actif: onglet === "candidatures", pastille: candidatures.count ?? 0 },
          ]}
        />
      </div>
      <ListeNotifications key={onglet} initiales={notifications} moi={{ id: moi.id, pseudo: moi.pseudo }} types={types} />
    </>
  );
}
