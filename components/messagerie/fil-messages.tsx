"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarClock, Ban, ExternalLink } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { BoutonSignaler } from "@/components/signaler";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageFormulaire, Textarea } from "@/components/ui/champs";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { bloquer, debloquer, envoyerMessage, marquerLus } from "@/lib/actions/messagerie";
import { cn, dateRelative, nomComplet } from "@/lib/utils";
import type { AuteurResume, Message } from "@/lib/types";

/** Porte d'échange affichée en carte « Choisir un créneau ». */
export type CartePorte = {
  id: string;
  type: "recommandation" | "echange";
  lien_rdv: string | null;
  projet_id: string;
};

type Props = {
  conversationId: string;
  moiId: string;
  autre: AuteurResume;
  messagesInitiaux: Message[];
  portes: Record<string, CartePorte>;
  bloqueeParMoi: boolean;
  bloqueeParAutre: boolean;
};

/** Ajoute des messages sans doublon, triés par date. */
function fusionner(actuels: Message[], nouveaux: Message[]) {
  const parId = new Map(actuels.map((m) => [m.id, m]));
  for (const m of nouveaux) parId.set(m.id, m);
  return [...parId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

/**
 * Fil d'une conversation en temps réel (Supabase Realtime, INSERT sur messages).
 * La RLS s'applique aussi aux événements : on ne reçoit que nos conversations.
 */
export function FilMessages({
  conversationId,
  moiId,
  autre,
  messagesInitiaux,
  portes: portesInitiales,
  bloqueeParMoi: bloqueeParMoiInitial,
  bloqueeParAutre,
}: Props) {
  const [messages, setMessages] = useState<Message[]>(messagesInitiaux);
  const [portes, setPortes] = useState<Record<string, CartePorte>>(portesInitiales);
  const [contenu, setContenu] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [bloqueeParMoi, setBloqueeParMoi] = useState(bloqueeParMoiInitial);
  const [enCours, demarrer] = useTransition();
  const basRef = useRef<HTMLLIElement>(null);
  const supabaseRef = useRef(creerClientNavigateur());

  const bloquee = bloqueeParMoi || bloqueeParAutre;

  // Charge la porte d'un message reçu en direct (carte « Choisir un créneau »).
  const chargerPorte = useCallback(async (porteId: string) => {
    const { data } = await supabaseRef.current
      .from("portes")
      .select("id, type, lien_rdv, projet_id")
      .eq("id", porteId)
      .maybeSingle();
    if (data) setPortes((p) => ({ ...p, [porteId]: data as CartePorte }));
  }, []);

  // Abonnement temps réel aux nouveaux messages de cette conversation.
  useEffect(() => {
    const supabase = supabaseRef.current;
    const canal = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (charge) => {
          const m = charge.new as Message;
          setMessages((actuels) => fusionner(actuels, [m]));
          if (m.porte_id) void chargerPorte(m.porte_id);
          if (m.auteur_id !== moiId) void marquerLus(conversationId);
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [conversationId, moiId, chargerPorte]);

  // À l'ouverture : les messages reçus sont marqués comme lus.
  useEffect(() => {
    void marquerLus(conversationId);
  }, [conversationId]);

  // Défilement automatique vers le dernier message.
  useEffect(() => {
    basRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Filet de sécurité si le temps réel est lent : relit les messages récents.
  async function rafraichir() {
    const dernier = messages[messages.length - 1]?.created_at ?? "1970-01-01T00:00:00Z";
    const { data } = await supabaseRef.current
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .gte("created_at", dernier)
      .order("created_at", { ascending: true });
    if (data) setMessages((actuels) => fusionner(actuels, data as Message[]));
  }

  function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    const texte = contenu;
    demarrer(async () => {
      const r = await envoyerMessage(conversationId, texte);
      if (r.ok) {
        setContenu("");
        await rafraichir();
      } else {
        setErreur(r.erreur);
      }
    });
  }

  function basculerBlocage() {
    demarrer(async () => {
      const r = bloqueeParMoi ? await debloquer(conversationId) : await bloquer(conversationId);
      if (r.ok) setBloqueeParMoi(!bloqueeParMoi);
      else setErreur(r.erreur);
    });
  }

  return (
    <Card className="flex h-[calc(100vh-180px)] min-h-[480px] flex-col overflow-hidden">
      {/* En-tête : l'autre participant, Bloquer, Signaler */}
      <div className="flex flex-wrap items-center gap-3 border-b border-bordure px-4 py-3">
        <Link href={`/u/${autre.pseudo}`} className="flex min-w-0 items-center gap-3">
          <Avatar prenom={autre.prenom} nom={autre.nom} githubPseudo={autre.github_pseudo} taille="sm" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium hover:underline">{nomComplet(autre)}</span>
            <BadgesMembre membre={autre} />
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <Button variante={bloqueeParMoi ? "secondaire" : "danger"} taille="sm" onClick={basculerBlocage} disabled={enCours}>
            <Ban className="h-4 w-4" aria-hidden />
            {bloqueeParMoi ? "Débloquer" : "Bloquer"}
          </Button>
          <BoutonSignaler cibleType="conversation" cibleId={conversationId} />
        </div>
      </div>

      {/* Messages */}
      <ol className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite" aria-label="Messages de la conversation">
        {messages.map((m) => {
          const deMoi = m.auteur_id === moiId;
          const porte = m.porte_id ? portes[m.porte_id] : undefined;
          return (
            <li key={m.id} className={cn("group flex flex-col", deMoi ? "items-end" : "items-start")}>
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words",
                  deMoi ? "bg-violet text-white" : "bg-fond text-texte",
                )}
              >
                {m.contenu}
              </div>
              {porte?.type === "echange" && (
                <div className="mt-2 max-w-[80%] rounded-[12px] border border-vert/40 bg-vert-clair p-3 text-sm text-vert-texte">
                  <p className="flex items-center gap-1.5 font-medium">
                    <CalendarClock className="h-4 w-4" aria-hidden />
                    Proposition d&apos;échange
                  </p>
                  <p className="mt-1 text-xs">
                    Aucune donnée n&apos;est transmise : tu choisis toi-même un créneau sur l&apos;outil du pro.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {porte.lien_rdv && (
                      <a
                        href={porte.lien_rdv}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium text-vert-texte hover:underline"
                      >
                        Choisir un créneau <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    )}
                    <Link href={`/p/${porte.projet_id}`} className="inline-flex items-center rounded-full px-3 py-1 text-xs hover:underline">
                      Voir le projet relu
                    </Link>
                  </div>
                </div>
              )}
              <span className="mt-0.5 flex items-center gap-2 text-xs text-texte-doux">
                {dateRelative(m.created_at)}
                {deMoi && m.lu_at && <span>· Lu</span>}
                {!deMoi && (
                  <span className="opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <BoutonSignaler cibleType="message" cibleId={m.id} />
                  </span>
                )}
              </span>
            </li>
          );
        })}
        <li ref={basRef} aria-hidden className="h-px" />
      </ol>

      {/* Saisie */}
      <div className="border-t border-bordure px-4 py-3">
        {bloquee ? (
          <p className="text-sm text-texte-doux">
            {bloqueeParMoi
              ? "Tu as bloqué cette conversation. Débloque-la pour écrire à nouveau."
              : "Cette conversation est bloquée : aucun message ne peut être envoyé."}
          </p>
        ) : (
          <form onSubmit={envoyer} className="space-y-2">
            <label htmlFor="nouveau-message" className="sr-only">Écrire un message</label>
            <Textarea
              id="nouveau-message"
              value={contenu}
              onChange={(e) => setContenu(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              maxLength={2000}
              placeholder="Écris un message (Entrée pour envoyer, Maj + Entrée pour aller à la ligne)"
              className="min-h-16"
            />
            <MessageFormulaire erreur={erreur} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-texte-doux">N&apos;indique pas de données sensibles.</span>
              <Button type="submit" disabled={enCours || contenu.trim().length === 0}>
                {enCours ? "Envoi…" : "Envoyer"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
