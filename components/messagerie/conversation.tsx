"use client";
import { Fragment, useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowUp, Ban, Flag, MoreHorizontal, Plus, Trash2, User } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { bloquerConversation, envoyerMessage, marquerLu, supprimerMessage } from "@/lib/actions/messagerie";
import { Avatar } from "@/components/avatar";
import { BadgeRecruteur, NomAvecBadges } from "@/components/badges";
import { DialogueSignaler } from "@/components/post/dialogue-signaler";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEnLigne } from "@/components/temps-reel/presence";
import { recalculerCompteurs } from "@/components/temps-reel/compteurs";
import { heureSeule, FUSEAU, jourParis } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CartePartagee } from "@/components/messagerie/carte-partagee";
import { PanneauJoindre, type ElementJoignable } from "@/components/messagerie/panneau-joindre";
import { chargerCartes, cleCarte, type Carte, type LigneConversation, type Message, type TypeMessage } from "@/components/messagerie/donnees";

const CINQ_MINUTES = 5 * 60_000;

/** « Aujourd'hui », « Hier », ou « lundi 30 novembre ». */
function jourDe(date: string) {
  const d = new Date(date);
  const aujourdhui = new Date();
  const hier = new Date(Date.now() - 86_400_000);
  if (jourParis(d) === jourParis(aujourdhui)) return "Aujourd'hui";
  if (jourParis(d) === jourParis(hier)) return "Hier";
  return d.toLocaleDateString("fr-FR", { timeZone: FUSEAU, weekday: "long", day: "numeric", month: "long" });
}

/**
 * Une conversation (section 5.7) : bulles, heures et « vu » en monospace, « écrit… » (Broadcast),
 * nouveaux messages en temps réel (postgres_changes), cartes partagées, blocage et signalement.
 */
export function Conversation({
  moiId,
  conv,
  messagesInitiaux,
  cartesInitiales,
  bloqueParAutre,
  projets,
  offres,
}: {
  moiId: string;
  conv: LigneConversation;
  messagesInitiaux: Message[];
  cartesInitiales: Record<string, Carte>;
  bloqueParAutre: boolean;
  projets: ElementJoignable[];
  offres: ElementJoignable[];
}) {
  const router = useRouter();
  const id = conv.conversation_id;
  const [messages, setMessages] = useState(messagesInitiaux);
  const [cartes, setCartes] = useState(cartesInitiales);
  const [autreLuA, setAutreLuA] = useState(conv.autre_dernier_lu_at);
  const [bloqueParMoi, setBloqueParMoi] = useState(conv.bloque_par_moi);
  const [ecrit, setEcrit] = useState(false);
  const [texte, setTexte] = useState("");
  const [joindre, setJoindre] = useState(false);
  const [signalement, setSignalement] = useState<{ type: "profil" | "message"; id: string } | null>(null);
  const [, demarrer] = useTransition();
  const enLigne = useEnLigne(conv.interlocuteur_id);
  const finRef = useRef<HTMLDivElement>(null);
  const canalRef = useRef<ReturnType<ReturnType<typeof creerClientNavigateur>["channel"]> | null>(null);
  const dernierEnvoiEcrit = useRef(0);
  const minuteurEcrit = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bloquee = bloqueParMoi || bloqueParAutre;

  // Marque la conversation comme lue, puis met à jour les pastilles et la liste.
  const lire = useCallback(async () => {
    await marquerLu(id);
    recalculerCompteurs();
  }, [id]);

  useEffect(() => {
    void lire();
  }, [lire]);

  // Défile jusqu'au dernier message.
  useEffect(() => {
    finRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, ecrit]);

  // Temps réel : nouveaux messages, messages supprimés, « vu », « écrit… ».
  useEffect(() => {
    const supabase = creerClientNavigateur();
    let annule = false;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (annule) return;
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      const canal = supabase
        .channel(`conversation:${id}`, { config: { broadcast: { self: false } } })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, async (charge) => {
          const m = charge.new as Message;
          setMessages((liste) => {
            if (liste.some((x) => x.id === m.id)) return liste;
            // Mon propre message : il remplace sa version « en attente ».
            const attente = liste.findIndex((x) => x.enAttente && x.auteur_id === m.auteur_id && x.contenu === m.contenu && x.type === m.type && x.ref_id === m.ref_id);
            if (attente >= 0) return liste.map((x, i) => (i === attente ? m : x));
            return [...liste, m];
          });
          if (m.auteur_id !== moiId) {
            setEcrit(false);
            void lire();
          }
          if (m.type !== "texte" && m.ref_id) {
            const nouvelles = await chargerCartes(supabase, [m]);
            setCartes((c) => ({ ...c, ...nouvelles }));
          }
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, (charge) => {
          const m = charge.new as Message;
          setMessages((liste) => liste.map((x) => (x.id === m.id ? { ...x, supprime: m.supprime } : x)));
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "participants", filter: `conversation_id=eq.${id}` }, (charge) => {
          const p = charge.new as { profil_id: string; dernier_lu_at: string };
          if (p.profil_id === conv.interlocuteur_id) setAutreLuA(p.dernier_lu_at);
        })
        .on("broadcast", { event: "ecrit" }, (charge) => {
          if ((charge.payload as { id?: string })?.id !== conv.interlocuteur_id) return;
          setEcrit(true);
          if (minuteurEcrit.current) clearTimeout(minuteurEcrit.current);
          minuteurEcrit.current = setTimeout(() => setEcrit(false), 3500);
        })
        .subscribe();
      canalRef.current = canal;
    })();
    return () => {
      annule = true;
      if (minuteurEcrit.current) clearTimeout(minuteurEcrit.current);
      if (canalRef.current) void supabase.removeChannel(canalRef.current);
      canalRef.current = null;
    };
  }, [id, moiId, conv.interlocuteur_id, lire]);

  // Prévient l'autre que j'écris (au plus une fois toutes les 2 secondes).
  function signalerEcriture() {
    const maintenant = Date.now();
    if (maintenant - dernierEnvoiEcrit.current < 2000 || !canalRef.current) return;
    dernierEnvoiEcrit.current = maintenant;
    void canalRef.current.send({ type: "broadcast", event: "ecrit", payload: { id: moiId } });
  }

  // Envoi optimiste : la bulle apparaît tout de suite, puis elle est confirmée par le serveur.
  function envoyer(contenu: string, type: TypeMessage = "texte", refId: string | null = null) {
    if (bloquee) return;
    if (type === "texte" && !contenu.trim()) return;
    const tempId = `attente-${Date.now()}`;
    const provisoire: Message = {
      id: tempId,
      conversation_id: id,
      auteur_id: moiId,
      contenu: contenu.trim(),
      type,
      ref_id: refId,
      supprime: false,
      created_at: new Date().toISOString(),
      enAttente: true,
    };
    setMessages((l) => [...l, provisoire]);
    demarrer(async () => {
      const r = await envoyerMessage({ conversationId: id, contenu: contenu.trim(), type, refId });
      if (!r.ok) {
        setMessages((l) => l.filter((m) => m.id !== tempId));
        toast.error(r.erreur);
        return;
      }
      const vrai = r.donnees!;
      setMessages((l) =>
        l.some((m) => m.id === vrai.id) ? l.filter((m) => m.id !== tempId) : l.map((m) => (m.id === tempId ? { ...m, id: vrai.id, created_at: vrai.created_at, enAttente: false } : m)),
      );
    });
  }

  function surEnvoi(e: { preventDefault: () => void }) {
    e.preventDefault();
    const t = texte;
    if (!t.trim()) return;
    setTexte("");
    envoyer(t);
  }

  async function joindreElement(type: "post" | "offre", el: ElementJoignable) {
    setJoindre(false);
    if (!cartes[cleCarte(type, el.id)]) {
      const supabase = creerClientNavigateur();
      const nouvelles = await chargerCartes(supabase, [{ type, ref_id: el.id, supprime: false }]);
      setCartes((c) => ({ ...c, ...nouvelles }));
    }
    envoyer("", type, el.id);
  }

  function basculerBlocage() {
    demarrer(async () => {
      const suivant = !bloqueParMoi;
      const r = await bloquerConversation(id, suivant);
      if (!r.ok) return void toast.error(r.erreur);
      setBloqueParMoi(suivant);
      toast(suivant ? `Conversation bloquée : ${conv.interlocuteur_prenom} ne peut plus vous écrire.` : "Conversation débloquée");
      router.refresh();
    });
  }

  // Mon dernier message lu par l'autre → « vu · 14:06 ».
  const mesMessages = messages.filter((m) => m.auteur_id === moiId && !m.enAttente);
  const monDernier = mesMessages[mesMessages.length - 1];
  const vu = monDernier && new Date(autreLuA).getTime() >= new Date(monDernier.created_at).getTime();

  const sousTitre = [
    conv.interlocuteur_recruteur ? `Recruteur${conv.interlocuteur_entreprise ? ` · ${conv.interlocuteur_entreprise}` : ""}` : conv.interlocuteur_titre,
    enLigne ? "en ligne" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-white lg:static lg:z-auto lg:h-full">
      {/* En-tête : retour, avatar, nom, « Recruteur · Entreprise · en ligne », menu « … » */}
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-2 pt-[env(safe-area-inset-top)] lg:px-4">
        <Link href="/messages" aria-label="Retour aux conversations" className="flex size-11 items-center justify-center rounded-full hover:bg-gris-100 lg:hidden">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <Link href={`/in/${conv.interlocuteur_pseudo}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pr-2">
          <Avatar
            profil={{ id: conv.interlocuteur_id, prenom: conv.interlocuteur_prenom, nom: conv.interlocuteur_nom, avatar_url: conv.interlocuteur_avatar }}
            taille={40}
            enLigne={enLigne}
          />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <NomAvecBadges
                prenom={conv.interlocuteur_prenom}
                nom={conv.interlocuteur_nom}
                verifie={conv.interlocuteur_verifie}
                etoile={conv.interlocuteur_etoile}
                className="min-w-0 text-[15px] font-semibold"
              />
              {conv.interlocuteur_recruteur && <BadgeRecruteur className="shrink-0" />}
            </span>
            {sousTitre && <span className="block truncate text-[12.5px] text-gris-500">{sousTitre}</span>}
          </span>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Plus d'actions" className="flex size-11 items-center justify-center rounded-full hover:bg-gris-100">
            <MoreHorizontal className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/in/${conv.interlocuteur_pseudo}`)}>
              <User className="size-4" aria-hidden /> Voir le profil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={basculerBlocage}>
              <Ban className="size-4" aria-hidden /> {bloqueParMoi ? "Débloquer" : "Bloquer"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setSignalement({ type: "profil", id: conv.interlocuteur_id })}>
              <Flag className="size-4" aria-hidden /> Signaler
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Fil des messages */}
      <div className="min-h-0 flex-1 overflow-y-auto bg-gris-50 px-3 py-4 lg:px-6" aria-live="polite" aria-relevant="additions">
        {messages.length === 0 && (
          <div className="mx-auto mt-10 max-w-xs text-center">
            <Avatar
              profil={{ id: conv.interlocuteur_id, prenom: conv.interlocuteur_prenom, nom: conv.interlocuteur_nom, avatar_url: conv.interlocuteur_avatar }}
              taille={64}
              className="mx-auto"
            />
            <p className="mt-3 text-[15px] font-semibold">
              {conv.interlocuteur_prenom} {conv.interlocuteur_nom}
            </p>
            <p className="mt-1 text-[13.5px] text-gris-500">Présente-toi en une phrase, et partage un projet avec le bouton « + ».</p>
          </div>
        )}
        <ol className="mx-auto flex max-w-[720px] flex-col">
          {messages.map((m, i) => {
            const precedent = messages[i - 1];
            const suivant = messages[i + 1];
            const deMoi = m.auteur_id === moiId;
            const nouveauJour = !precedent || jourParis(precedent.created_at) !== jourParis(m.created_at);
            const finDeGroupe =
              !suivant || suivant.auteur_id !== m.auteur_id || new Date(suivant.created_at).getTime() - new Date(m.created_at).getTime() > CINQ_MINUTES;
            const debutDeGroupe = !precedent || precedent.auteur_id !== m.auteur_id || nouveauJour;
            return (
              <Fragment key={m.id}>
                {nouveauJour && (
                  <li className="my-3 text-center">
                    <span className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-gris-500 ring-1 ring-border">{jourDe(m.created_at)}</span>
                  </li>
                )}
                <li className={cn("group flex flex-col", deMoi ? "items-end" : "items-start", debutDeGroupe ? "mt-3" : "mt-1")}>
                  <div className={cn("flex max-w-[85%] items-center gap-1", deMoi ? "flex-row-reverse" : "flex-row")}>
                    {m.supprime ? (
                      <p className="rounded-[18px] border border-dashed border-border px-3.5 py-2 text-[13.5px] italic text-gris-500">Message supprimé</p>
                    ) : m.type === "texte" ? (
                      <p
                        className={cn(
                          "whitespace-pre-wrap break-words rounded-[18px] px-3.5 py-2 text-[14.5px] leading-snug",
                          deMoi ? "bg-noir text-white" : "border border-border bg-white text-noir",
                          m.enAttente && "opacity-60",
                        )}
                      >
                        {m.contenu}
                      </p>
                    ) : (
                      <div className={cn(m.enAttente && "opacity-60")}>
                        <CartePartagee carte={m.ref_id ? cartes[cleCarte(m.type, m.ref_id)] : undefined} deMoi={deMoi} />
                        {m.contenu && <p className="mt-1 whitespace-pre-wrap text-[14px]">{m.contenu}</p>}
                      </div>
                    )}
                    {!m.supprime && !m.enAttente && (
                      <button
                        type="button"
                        onClick={() =>
                          deMoi
                            ? demarrer(async () => {
                                const r = await supprimerMessage(m.id);
                                if (!r.ok) return void toast.error(r.erreur);
                                setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, supprime: true } : x)));
                              })
                            : setSignalement({ type: "message", id: m.id })
                        }
                        aria-label={deMoi ? "Supprimer ce message" : "Signaler ce message"}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-gris-400 opacity-0 transition-opacity hover:bg-gris-100 hover:text-noir focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        {deMoi ? <Trash2 className="size-3.5" aria-hidden /> : <Flag className="size-3.5" aria-hidden />}
                      </button>
                    )}
                  </div>
                  {finDeGroupe && (
                    <span className="mt-1 px-1 font-mono text-[11px] text-gris-500">
                      {m.enAttente ? "envoi…" : heureSeule(m.created_at)}
                      {deMoi && m.id === monDernier?.id && vu && <> · vu · {heureSeule(autreLuA)}</>}
                    </span>
                  )}
                </li>
              </Fragment>
            );
          })}
          {ecrit && (
            <li className="mt-3 flex items-center gap-2 text-gris-500" aria-label={`${conv.interlocuteur_prenom} écrit`}>
              <span className="flex h-8 items-center gap-1 rounded-[18px] border border-border bg-white px-3">
                {[0, 1, 2].map((n) => (
                  <span key={n} className="size-1.5 animate-bounce rounded-full bg-gris-400 motion-reduce:animate-none" style={{ animationDelay: `${n * 0.15}s` }} />
                ))}
              </span>
              <span className="font-mono text-[11.5px]">écrit…</span>
            </li>
          )}
        </ol>
        <div ref={finRef} />
      </div>

      {/* Zone de saisie, ou bandeau si la conversation est bloquée */}
      {bloquee ? (
        <div className="shrink-0 border-t border-border px-4 py-4 pb-[max(16px,env(safe-area-inset-bottom))] text-center text-[13.5px] text-gris-600">
          {bloqueParMoi ? (
            <>
              Vous avez bloqué cette conversation.{" "}
              <button type="button" onClick={basculerBlocage} className="font-semibold text-noir underline underline-offset-4">
                Débloquer
              </button>
            </>
          ) : (
            "Vous ne pouvez plus écrire dans cette conversation."
          )}
        </div>
      ) : (
        <form onSubmit={surEnvoi} className="flex shrink-0 items-end gap-2 border-t border-border bg-white px-3 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:px-4">
          <button
            type="button"
            onClick={() => setJoindre(true)}
            aria-label="Joindre un projet ou une offre"
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:border-noir"
          >
            <Plus className="size-5" aria-hidden />
          </button>
          <label className="min-w-0 flex-1">
            <span className="sr-only">Écrire un message</span>
            <textarea
              value={texte}
              onChange={(e) => {
                setTexte(e.target.value.slice(0, 3000));
                signalerEcriture();
              }}
              onKeyDown={(e) => {
                // Entrée envoie, Maj + Entrée passe à la ligne.
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  surEnvoi(e);
                }
              }}
              rows={1}
              placeholder="Écrire un message…"
              className="block max-h-36 min-h-11 w-full resize-none rounded-[22px] bg-gris-100 px-4 py-[11px] text-[14.5px] leading-snug outline-none [field-sizing:content] placeholder:text-gris-500 focus:ring-2 focus:ring-noir"
            />
          </label>
          <button
            type="submit"
            disabled={!texte.trim()}
            aria-label="Envoyer"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-noir text-white transition-opacity disabled:opacity-30"
          >
            <ArrowUp className="size-5" aria-hidden />
          </button>
        </form>
      )}

      <PanneauJoindre ouvert={joindre} onOuvertChange={setJoindre} projets={projets} offres={offres} onChoisir={joindreElement} />
      {signalement && (
        <DialogueSignaler ouvert onOuvertChange={(o) => !o && setSignalement(null)} cibleType={signalement.type} cibleId={signalement.id} />
      )}
    </div>
  );
}
