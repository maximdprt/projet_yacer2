"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";

/**
 * Cloche des notifications (barre du haut). Le nombre initial vient du serveur,
 * puis chaque nouvelle notification (INSERT, Realtime + RLS) l'incrémente.
 */
export function Cloche({ profilId, nonLues }: { profilId: string; nonLues: number }) {
  const [compteRecu, setCompteRecu] = useState(nonLues);
  const [base, setBase] = useState(nonLues);
  const chemin = usePathname();

  // Le serveur renvoie un nouveau nombre à chaque navigation : on le reprend
  // (ajustement pendant le rendu, recommandé par React plutôt qu'un effet).
  if (base !== nonLues) {
    setBase(nonLues);
    setCompteRecu(nonLues);
  }

  // Sur la page des notifications, la pastille disparaît (elles y sont lues).
  const compte = chemin === "/notifications" ? 0 : compteRecu;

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

  const libelle = compte > 0 ? `Notifications, ${compte} non lue${compte > 1 ? "s" : ""}` : "Notifications";

  return (
    <Link
      href="/notifications"
      aria-label={libelle}
      className="relative flex flex-col items-center px-2 text-xs text-texte-doux hover:text-texte"
    >
      <Bell className="h-5 w-5" aria-hidden />
      <span className="hidden sm:block" aria-hidden>
        Notifications
      </span>
      {compte > 0 && (
        <span
          aria-hidden
          className="absolute -top-1 right-1 min-w-[18px] rounded-full bg-corail-texte px-1 text-center text-[11px] font-medium leading-[18px] text-white"
        >
          {compte > 99 ? "99+" : compte}
        </span>
      )}
    </Link>
  );
}
