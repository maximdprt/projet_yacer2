"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Search } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { Avatar } from "@/components/avatar";
import { BadgeRecruteur, NomAvecBadges } from "@/components/badges";
import { useEnLigne } from "@/components/temps-reel/presence";
import { heureMessage } from "@/lib/format";
import { cn } from "@/lib/utils";
import { chargerConversations, type LigneConversation } from "@/components/messagerie/donnees";

type Filtre = "tout" | "recruteurs" | "non_lus";

/**
 * Liste des conversations (section 5.7) : recherche, onglets centrés Tout | Recruteurs | Non lus,
 * mise à jour en temps réel (nouveau message, conversation lue).
 */
export function ListeConversations({ initiales, moiId }: { initiales: LigneConversation[]; moiId: string }) {
  const chemin = usePathname();
  const [conversations, setConversations] = useState(initiales);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("tout");

  // Temps réel : on recharge la liste à chaque nouveau message ou lecture.
  useEffect(() => {
    const supabase = creerClientNavigateur();
    let annule = false;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    const recharger = async () => {
      const lignes = await chargerConversations(supabase);
      if (!annule) setConversations(lignes);
    };
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (annule) return;
      // Sans le jeton du membre, la RLS ne laisse passer aucun événement.
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      canal = supabase
        .channel(`liste-conversations-${moiId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, recharger)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "participants", filter: `profil_id=eq.${moiId}` }, recharger)
        .subscribe();
    })();
    // La conversation ouverte prévient quand elle a été lue.
    window.addEventListener("compteurs:recalculer", recharger);
    return () => {
      annule = true;
      window.removeEventListener("compteurs:recalculer", recharger);
      if (canal) void supabase.removeChannel(canal);
    };
  }, [moiId]);

  const nbRecruteursNonLus = conversations.filter((c) => c.interlocuteur_recruteur && c.nb_non_lus > 0).length;
  const visibles = useMemo(() => {
    const r = recherche.trim().toLowerCase();
    return conversations.filter((c) => {
      if (filtre === "recruteurs" && !c.interlocuteur_recruteur) return false;
      if (filtre === "non_lus" && c.nb_non_lus === 0) return false;
      if (!r) return true;
      return `${c.interlocuteur_prenom} ${c.interlocuteur_nom} ${c.interlocuteur_entreprise ?? ""} ${c.interlocuteur_pseudo}`.toLowerCase().includes(r);
    });
  }, [conversations, recherche, filtre]);

  const onglets: { valeur: Filtre; libelle: string; pastille?: number }[] = [
    { valeur: "tout", libelle: "Tout" },
    { valeur: "recruteurs", libelle: "Recruteurs", pastille: nbRecruteursNonLus },
    { valeur: "non_lus", libelle: "Non lus" },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 border-b border-border px-4 pb-3 pt-3">
        <label className="flex h-11 items-center gap-2 rounded-full bg-gris-100 px-4 focus-within:ring-2 focus-within:ring-noir">
          <Search className="size-4 shrink-0 text-gris-500" aria-hidden />
          <span className="sr-only">Rechercher une conversation</span>
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher une personne, une entreprise"
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-gris-500"
          />
        </label>
        <div role="tablist" aria-label="Filtrer les conversations" className="flex justify-center">
          <div className="inline-flex max-w-full gap-1 rounded-full bg-gris-100 p-1">
            {onglets.map((o) => (
              <button
                key={o.valeur}
                type="button"
                role="tab"
                aria-selected={filtre === o.valeur}
                onClick={() => setFiltre(o.valeur)}
                className={cn(
                  "flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13.5px] font-medium transition-colors",
                  filtre === o.valeur ? "bg-noir text-white" : "text-gris-600 hover:text-noir",
                )}
              >
                {o.libelle}
                {!!o.pastille && (
                  <span className="min-w-[18px] rounded-full bg-accent px-1 text-center text-[11px] font-semibold leading-[18px] text-accent-foreground">
                    {o.pastille}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-gris-100">
            <MessageCircle className="size-6 text-gris-500" aria-hidden />
          </span>
          <p className="mt-4 text-[15px] font-semibold">
            {conversations.length === 0 ? "Aucune conversation pour l'instant" : "Aucune conversation ici"}
          </p>
          <p className="mt-1 text-[13.5px] text-gris-500">
            {conversations.length === 0 ? "Écris à un membre depuis son profil : tout le monde peut écrire à tout le monde." : "Essaie un autre onglet ou une autre recherche."}
          </p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {visibles.map((c) => (
            <LigneConv key={c.conversation_id} c={c} moiId={moiId} active={chemin === `/messages/${c.conversation_id}`} />
          ))}
        </ul>
      )}
    </div>
  );
}

function LigneConv({ c, moiId, active }: { c: LigneConversation; moiId: string; active: boolean }) {
  const enLigne = useEnLigne(c.interlocuteur_id);
  const nonLu = c.nb_non_lus > 0;
  const deMoi = c.dernier_auteur_id === moiId;
  return (
    <li>
      <Link
        href={`/messages/${c.conversation_id}`}
        aria-current={active ? "page" : undefined}
        className={cn("flex min-h-[72px] items-center gap-3 px-4 py-3 transition-colors hover:bg-gris-50", active && "bg-gris-100 hover:bg-gris-100")}
      >
        {c.interlocuteur_recruteur && c.interlocuteur_entreprise ? (
          // Recruteur : avatar carré de l'entreprise, avec la photo de la personne en petit.
          <span className="relative">
            <Avatar profil={{ id: `${c.interlocuteur_id}-e`, nom: c.interlocuteur_entreprise, logo_url: c.interlocuteur_entreprise_logo }} taille={48} carre enLigne={enLigne} />
            <Avatar
              profil={{ id: c.interlocuteur_id, prenom: c.interlocuteur_prenom, nom: c.interlocuteur_nom, avatar_url: c.interlocuteur_avatar }}
              taille={22}
              className="absolute -bottom-1 -left-1 rounded-full ring-2 ring-white"
            />
          </span>
        ) : (
          <Avatar profil={{ id: c.interlocuteur_id, prenom: c.interlocuteur_prenom, nom: c.interlocuteur_nom, avatar_url: c.interlocuteur_avatar }} taille={48} enLigne={enLigne} />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <NomAvecBadges
              prenom={c.interlocuteur_prenom}
              nom={c.interlocuteur_nom}
              verifie={c.interlocuteur_verifie}
              etoile={c.interlocuteur_etoile}
              className={cn("min-w-0 text-[15px]", nonLu ? "font-semibold" : "font-medium")}
            />
            {c.interlocuteur_recruteur && <BadgeRecruteur className="shrink-0" />}
            <span className={cn("ml-auto shrink-0 font-mono text-[11.5px]", nonLu ? "text-noir" : "text-gris-500")}>{heureMessage(c.dernier_message_at)}</span>
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", nonLu ? "font-medium text-noir" : "text-gris-500")}>
              {c.apercu ? `${deMoi ? "Vous : " : ""}${c.apercu}` : c.interlocuteur_entreprise ? `Recruteur · ${c.interlocuteur_entreprise}` : (c.interlocuteur_titre ?? "Nouvelle conversation")}
            </span>
            {nonLu && (
              <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-label={`${c.nb_non_lus} message${c.nb_non_lus > 1 ? "s" : ""} non lu${c.nb_non_lus > 1 ? "s" : ""}`} />
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}
