"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bell, BadgeCheck, Briefcase, GraduationCap, Heart, KeyRound, MessageCircle, MessageSquare, Sparkles, UserPlus, X } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { marquerNotificationsLues, supprimerNotification } from "@/lib/actions/notifications";
import { Avatar } from "@/components/avatar";
import { recalculerCompteurs } from "@/components/temps-reel/compteurs";
import { ilYA } from "@/lib/format";
import { COLONNES_AUTEUR, type Auteur } from "@/lib/types";
import { cn } from "@/lib/utils";
import { lienNotification, texteNotification, type Notification, type TypeNotification } from "@/components/notifications/textes";

/** Petite icône posée sur l'avatar, selon le type. */
const ICONES: Record<TypeNotification, { icone: typeof Bell; classe: string }> = {
  jaime: { icone: Heart, classe: "bg-noir text-white" },
  commentaire: { icone: MessageSquare, classe: "bg-noir text-white" },
  reponse: { icone: MessageSquare, classe: "bg-noir text-white" },
  abonnement: { icone: UserPlus, classe: "bg-noir text-white" },
  recommandation: { icone: KeyRound, classe: "bg-accent text-accent-foreground" },
  message: { icone: MessageCircle, classe: "bg-noir text-white" },
  candidature: { icone: Briefcase, classe: "bg-accent text-accent-foreground" },
  nouvelle_candidature: { icone: Briefcase, classe: "bg-accent text-accent-foreground" },
  nouveau_post: { icone: Sparkles, classe: "bg-noir text-white" },
  eleve_verifie: { icone: BadgeCheck, classe: "bg-noir text-white" },
  alternance_validee: { icone: GraduationCap, classe: "bg-accent text-accent-foreground" },
};

/**
 * Liste des notifications, en temps réel. Les non-lues gardent leur point orange pendant
 * la visite ; elles sont marquées comme lues côté serveur dès l'ouverture de la page.
 */
export function ListeNotifications({
  initiales,
  moi,
  types,
}: {
  initiales: Notification[];
  moi: { id: string; pseudo: string };
  types: TypeNotification[] | null;
}) {
  const [notifications, setNotifications] = useState(initiales);
  const [, demarrer] = useTransition();

  // À l'ouverture : tout est lu (les pastilles de la navigation se remettent à zéro).
  useEffect(() => {
    if (!initiales.some((n) => !n.lu)) return;
    void marquerNotificationsLues(types ? initiales.filter((n) => !n.lu).map((n) => n.id) : undefined).then(() => recalculerCompteurs());
  }, [initiales, types]);

  // Temps réel : une nouvelle notification apparaît en haut de la liste.
  useEffect(() => {
    const supabase = creerClientNavigateur();
    let annule = false;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (annule) return;
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      canal = supabase
        .channel(`notifications-page-${moi.id}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `profil_id=eq.${moi.id}` }, async (charge) => {
          const brute = charge.new as Omit<Notification, "acteur">;
          if (types && !types.includes(brute.type)) return;
          let acteur: Auteur | null = null;
          if (brute.acteur_id) {
            const { data: a } = await supabase.from("profils").select(COLONNES_AUTEUR).eq("id", brute.acteur_id).maybeSingle();
            acteur = (a as unknown as Auteur | null) ?? null;
          }
          setNotifications((liste) => (liste.some((n) => n.id === brute.id) ? liste : [{ ...brute, acteur }, ...liste]));
          // Je suis sur la page : elle est lue tout de suite (le point orange reste affiché ici).
          void marquerNotificationsLues([brute.id]).then(() => recalculerCompteurs());
        })
        .subscribe();
    })();
    return () => {
      annule = true;
      if (canal) void supabase.removeChannel(canal);
    };
  }, [moi.id, types]);

  if (notifications.length === 0) {
    return (
      <div className="bg-white px-6 py-16 text-center md:rounded-xl md:border md:border-border">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gris-100">
          <Bell className="size-6 text-gris-500" aria-hidden />
        </span>
        <p className="mt-4 text-[16px] font-semibold">Rien de neuf pour l&apos;instant</p>
        <p className="mt-1 text-[14px] text-gris-500">Publie un projet : les J&apos;aime, commentaires et recommandations s&apos;afficheront ici.</p>
        <Link href="/creer" className="mt-4 inline-flex h-10 items-center rounded-full bg-noir px-5 text-[14px] font-semibold text-white">
          Créer un post
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border bg-white md:overflow-hidden md:rounded-xl md:border md:border-border">
      {notifications.map((n) => {
        const { qui, quoi, citation } = texteNotification(n);
        const { icone: Icone, classe } = ICONES[n.type];
        return (
          <li key={n.id} className={cn("group relative flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-gris-50", !n.lu && "bg-accent/[0.06]")}>
            <Link href={lienNotification(n, moi.pseudo)} className="absolute inset-0" aria-label={`${qui ? `${qui} ` : ""}${quoi}`} />
            <span className="relative shrink-0">
              {n.acteur ? (
                <Avatar profil={n.acteur} taille={48} />
              ) : (
                <span className="flex size-12 items-center justify-center rounded-full bg-gris-100">
                  <Bell className="size-5 text-gris-600" aria-hidden />
                </span>
              )}
              <span className={cn("absolute -bottom-0.5 -right-0.5 flex size-[22px] items-center justify-center rounded-full ring-2 ring-white", classe)}>
                <Icone className="size-3" strokeWidth={2.5} aria-hidden />
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] leading-snug text-noir">
                {qui && <strong className="font-semibold">{qui} </strong>}
                {quoi}
              </p>
              {citation && <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[13.5px] text-gris-600">« {citation} »</p>}
              <p className="mt-1 font-mono text-[11.5px] text-gris-500">{ilYA(n.created_at)}</p>
            </div>
            <div className="relative flex shrink-0 items-center gap-1">
              {!n.lu && <span className="size-2.5 rounded-full bg-accent" aria-label="Non lue" />}
              <button
                type="button"
                aria-label="Retirer cette notification"
                onClick={() =>
                  demarrer(async () => {
                    const r = await supprimerNotification(n.id);
                    if (!r.ok) return void toast.error(r.erreur);
                    setNotifications((l) => l.filter((x) => x.id !== n.id));
                  })
                }
                className="flex size-9 items-center justify-center rounded-full text-gris-400 opacity-0 transition-opacity hover:bg-gris-100 hover:text-noir focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
