"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/ui/toast";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { envoyerMessage, ouvrirConversation } from "@/lib/actions/messagerie";
import type { LigneConversation } from "@/lib/types";
import { useContactsPossibles, type Contact } from "./nouveau-message";

type Destinataire = { id: string; prenom: string; nom: string; github_pseudo: string | null; conversationId?: string };

/**
 * « Envoyer » un post dans la messagerie (barre d'actions de la carte de post) :
 * on choisit une conversation récente ou une personne autorisée par peut_ecrire,
 * on ajoute un message facultatif, et la conversation affiche « X a envoyé un post ».
 */
export function DialogueEnvoyerPost({
  projetId,
  ouvert,
  onFermer,
}: {
  projetId: string;
  ouvert: boolean;
  onFermer: () => void;
}) {
  const toast = useToast();
  const [recherche, setRecherche] = useState("");
  const [recents, setRecents] = useState<LigneConversation[]>([]);
  const [choix, setChoix] = useState<Destinataire | null>(null);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const { contacts } = useContactsPossibles(recherche);
  const champ = useRef<HTMLInputElement>(null);
  const fermer = useRef(onFermer);
  useEffect(() => {
    fermer.current = onFermer;
  }, [onFermer]);

  useEffect(() => {
    if (!ouvert) return;
    let annule = false;
    void creerClientNavigateur()
      .from("conversations_liste")
      .select("*")
      .eq("archivee", false)
      .eq("bloque_par_moi", false)
      .eq("bloque_par_autre", false)
      .order("dernier_message_at", { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (!annule) setRecents((data ?? []) as LigneConversation[]);
      });
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermer.current();
    document.addEventListener("keydown", touche);
    return () => {
      annule = true;
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  async function envoyer() {
    if (!choix) return;
    setEnvoi(true);
    let conversationId = choix.conversationId;
    if (!conversationId) {
      const r = await ouvrirConversation(choix.id);
      if (!r.ok || !r.donnees) {
        setEnvoi(false);
        toast(r.ok ? "Action impossible." : r.erreur, "erreur");
        return;
      }
      conversationId = r.donnees;
    }
    const r = await envoyerMessage(conversationId, "", "post", projetId);
    if (r.ok && message.trim()) await envoyerMessage(conversationId, message.trim(), "texte");
    setEnvoi(false);
    if (r.ok) {
      toast(`Post envoyé à ${choix.prenom}`);
      setChoix(null);
      setMessage("");
      setRecherche("");
      onFermer();
    } else toast(r.erreur, "erreur");
  }

  const suggestions: Destinataire[] = recherche.trim()
    ? contacts.map((c: Contact) => ({ id: c.id, prenom: c.prenom, nom: c.nom, github_pseudo: c.github_pseudo }))
    : recents.map((l) => ({
        id: l.interlocuteur_id,
        prenom: l.interlocuteur_prenom,
        nom: l.interlocuteur_nom,
        github_pseudo: l.interlocuteur_github,
        conversationId: l.conversation_id,
      }));

  return (
    <AnimatePresence>
      {ouvert && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && onFermer()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-envoyer-post"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16 }}
            className="w-full max-w-md overflow-hidden rounded-[16px] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-bordure px-4 py-3">
              <h2 id="titre-envoyer-post" className="text-base font-medium">Envoyer dans la messagerie</h2>
              <button type="button" aria-label="Fermer" onClick={onFermer} className="rounded-full p-1 hover:bg-fond">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="px-4 py-3">
              {choix ? (
                <div className="flex items-center gap-2 rounded-full bg-violet-clair py-1 pl-1 pr-3 text-sm text-violet-texte">
                  <Avatar prenom={choix.prenom} nom={choix.nom} githubPseudo={choix.github_pseudo} taille="xs" />
                  {choix.prenom} {choix.nom}
                  <button type="button" aria-label="Changer de destinataire" onClick={() => setChoix(null)} className="ml-auto">
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor="envoyer-post-nom" className="sr-only">Saisir un nom</label>
                  <input
                    id="envoyer-post-nom"
                    ref={champ}
                    autoFocus
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                    placeholder="Saisir un nom"
                    autoComplete="off"
                    className="h-10 w-full rounded-lg border border-bordure px-3 text-sm focus-visible:border-violet"
                  />
                  <p className="mt-3 text-xs font-medium text-texte-doux">{recherche.trim() ? "Résultats" : "Conversations récentes"}</p>
                  <ul className="mt-1 max-h-60 overflow-y-auto">
                    {suggestions.length === 0 && (
                      <li className="py-2 text-xs text-texte-doux">
                        {recherche.trim() ? "Personne ne correspond parmi les membres à qui tu peux écrire." : "Aucune conversation récente."}
                      </li>
                    )}
                    {suggestions.map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => setChoix(s)}
                          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-fond"
                        >
                          <Avatar prenom={s.prenom} nom={s.nom} githubPseudo={s.github_pseudo} taille="sm" />
                          <span className="text-sm">{s.prenom} {s.nom}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {choix && (
                <>
                  <label htmlFor="envoyer-post-message" className="mt-3 block text-sm font-medium">
                    Ajouter un message (facultatif)
                  </label>
                  <textarea
                    id="envoyer-post-message"
                    value={message}
                    maxLength={2000}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-bordure px-3 py-2 text-sm focus-visible:border-violet"
                  />
                  <p className="mt-1 text-xs text-texte-doux">N&apos;indique pas de données sensibles.</p>
                </>
              )}
            </div>

            <div className="flex justify-end border-t border-bordure px-4 py-3">
              <button
                type="button"
                disabled={!choix || envoi}
                onClick={() => void envoyer()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-violet px-4 text-sm font-medium text-white hover:bg-violet-texte disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden />
                {envoi ? "Envoi…" : "Envoyer"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
