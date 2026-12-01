"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { cn } from "@/lib/utils";

/**
 * Cloche des notifications de la barre du haut, alignée sur LienNav :
 * icône, libellé « Notifications » dessous, pastille rouge de non-lus,
 * trait sous l'onglet actif. Le nombre initial vient du serveur ; chaque
 * nouvelle notification (INSERT, Realtime + RLS) l'incrémente.
 */
export function Cloche({ profilId, nonLues }: { profilId: string; nonLues: number }) {
  const [compteRecu, setCompteRecu] = useState(nonLues);
  const [base, setBase] = useState(nonLues);
  const chemin = usePathname();
  const actif = chemin === "/notifications";

  // Le serveur renvoie un nouveau nombre à chaque navigation : on le reprend
  // (ajustement pendant le rendu, recommandé par React plutôt qu'un effet).
  if (base !== nonLues) {
    setBase(nonLues);
    setCompteRecu(nonLues);
  }
  // Sur la page des notifications, la pastille disparaît (elles y sont lues).
  const compte = actif ? 0 : compteRecu;

  useEffect(() => {
    const supabase = creerClientNavigateur();
    const canal = supabase
      .channel(`notifications-${profilId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `profil_id=eq.${profilId}` },
        () => setCompteRecu((c) => c + 1),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [profilId]);

  return (
    <Link
      href="/notifications"
      aria-current={actif ? "page" : undefined}
      aria-label={compte > 0 ? `Notifications, ${compte} non lue${compte > 1 ? "s" : ""}` : "Notifications"}
      className={cn(
        "relative flex min-w-[72px] flex-col items-center justify-center border-b-2 px-1 text-xs",
        actif ? "border-texte text-texte" : "border-transparent text-texte-doux hover:text-texte",
      )}
    >
      <span className="relative">
        <Bell className="h-6 w-6" aria-hidden />
        {compte > 0 && (
          <span
            aria-hidden
            className="absolute -right-2 -top-1 min-w-[18px] rounded-full bg-alerte px-1 text-center text-[11px] font-medium leading-[18px] text-white"
          >
            {compte > 99 ? "99+" : compte}
          </span>
        )}
      </span>
      <span className="mt-0.5" aria-hidden>
        Notifications
      </span>
    </Link>
  );
}
