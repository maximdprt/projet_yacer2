"use client";
import { useEffect, useSyncExternalStore } from "react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";

/**
 * Compteurs de non-lus (Messages, Notifications), mis à jour en temps réel.
 * Un petit magasin partagé : la barre du bas, la navigation de gauche et la cloche
 * lisent les mêmes chiffres. Une seule source (SourceCompteurs) écoute Realtime.
 */
type Compteurs = { messages: number; notifications: number };
let etat: Compteurs | null = null;
const abonnes = new Set<() => void>();

function definir(partiel: Partial<Compteurs>) {
  etat = { messages: 0, notifications: 0, ...etat, ...partiel };
  abonnes.forEach((f) => f());
}

function sAbonner(f: () => void) {
  abonnes.add(f);
  return () => abonnes.delete(f);
}

/** Chiffre en direct, ou la valeur rendue par le serveur tant que la source n'a rien reçu. */
export function useCompteur(cle: keyof Compteurs, initial: number) {
  return useSyncExternalStore(
    sAbonner,
    () => (etat ? etat[cle] : initial),
    () => initial,
  );
}

/** Écoute les insertions de notifications et de messages, et les lectures (participants). */
export function SourceCompteurs({ moiId, messages, notifications }: { moiId: string; messages: number; notifications: number }) {
  useEffect(() => {
    definir({ messages, notifications });
    const supabase = creerClientNavigateur();

    async function recompterNotifications() {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("profil_id", moiId)
        .eq("lu", false);
      definir({ notifications: count ?? 0 });
    }
    async function recompterMessages() {
      const { data } = await supabase.rpc("nb_non_lus");
      definir({ messages: (data as number | null) ?? 0 });
    }

    // Le canal temps réel doit porter le jeton du membre, sinon la RLS ne laisse rien passer.
    let canal: ReturnType<typeof supabase.channel> | null = null;
    let annule = false;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (annule) return;
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      canal = supabase
        .channel(`compteurs-${moiId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `profil_id=eq.${moiId}` }, recompterNotifications)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, recompterMessages)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "participants", filter: `profil_id=eq.${moiId}` }, recompterMessages)
        .subscribe();
    })();

    // Les pages qui marquent des éléments comme lus préviennent la source.
    const surChangement = () => {
      void recompterNotifications();
      void recompterMessages();
    };
    window.addEventListener("compteurs:recalculer", surChangement);
    return () => {
      annule = true;
      window.removeEventListener("compteurs:recalculer", surChangement);
      if (canal) void supabase.removeChannel(canal);
    };
  }, [moiId, messages, notifications]);
  return null;
}

/** À appeler après avoir marqué des notifications ou des messages comme lus. */
export function recalculerCompteurs() {
  window.dispatchEvent(new Event("compteurs:recalculer"));
}

/** Pastille orange avec le nombre, texte noir (rien si 0). */
export function Pastille({ cle, initial, className }: { cle: keyof Compteurs; initial: number; className?: string }) {
  const n = useCompteur(cle, initial);
  if (n <= 0) return null;
  return (
    <span
      aria-hidden
      className={
        className ??
        "absolute -right-2 -top-1.5 min-w-[18px] rounded-full bg-accent px-1 text-center text-[11px] font-semibold leading-[18px] text-accent-foreground ring-2 ring-white"
      }
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}

/** Point orange (« il y a du nouveau ») sur la cloche. */
export function PointNouveau({ cle, initial }: { cle: keyof Compteurs; initial: number }) {
  const n = useCompteur(cle, initial);
  if (n <= 0) return null;
  return <span aria-hidden className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-accent ring-2 ring-white" />;
}
