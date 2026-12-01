"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FolderGit2, Send, Smile, ThumbsUp } from "lucide-react";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { cn } from "@/lib/utils";

type ProjetPartageable = { id: string; titre: string };

/**
 * Zone de saisie, comme LinkedIn :
 * - champ qui s'agrandit avec le texte ; Entrée envoie, Maj + Entrée passe à la ligne ;
 * - emojis (emoji-mart, chargé à la demande) et « Partager un projet » ;
 * - 👍 envoie un « J'aime » rapide ; Envoyer s'active dès qu'il y a du texte.
 */
export function ZoneSaisie({
  moiId,
  desactive,
  raisonDesactive,
  compacte = false,
  onEnvoyer,
  onFrappe,
}: {
  moiId: string;
  desactive?: boolean;
  raisonDesactive?: string;
  compacte?: boolean;
  onEnvoyer: (contenu: string, type: "texte" | "like" | "post", projetId?: string | null) => void;
  onFrappe?: () => void;
}) {
  const [texte, setTexte] = useState("");
  const [emojisOuverts, setEmojisOuverts] = useState(false);
  const [projetsOuverts, setProjetsOuverts] = useState(false);
  const champ = useRef<HTMLTextAreaElement>(null);

  // Le champ s'agrandit avec le texte (jusqu'à environ 6 lignes).
  useEffect(() => {
    const el = champ.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, compacte ? 120 : 180)}px`;
  }, [texte, compacte]);

  if (desactive) {
    return (
      <p className="border-t border-bordure px-4 py-3 text-center text-sm text-texte-doux">
        {raisonDesactive ?? "Tu ne peux plus écrire dans cette conversation."}
      </p>
    );
  }

  function envoyerTexte() {
    const contenu = texte.trim();
    if (!contenu) return;
    onEnvoyer(contenu, "texte");
    setTexte("");
    champ.current?.focus();
  }

  function insererEmoji(emoji: string) {
    const el = champ.current;
    if (!el) {
      setTexte((t) => t + emoji);
      return;
    }
    const debut = el.selectionStart ?? texte.length;
    const fin = el.selectionEnd ?? texte.length;
    setTexte(texte.slice(0, debut) + emoji + texte.slice(fin));
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = el.selectionEnd = debut + emoji.length;
    });
  }

  return (
    <div className="relative border-t border-bordure">
      <label className="sr-only" htmlFor={`saisie-${moiId}-${compacte ? "f" : "p"}`}>
        Écrire un message
      </label>
      <textarea
        id={`saisie-${moiId}-${compacte ? "f" : "p"}`}
        ref={champ}
        rows={compacte ? 2 : 3}
        value={texte}
        maxLength={2000}
        placeholder="Écrire un message…"
        onChange={(e) => {
          setTexte(e.target.value);
          onFrappe?.();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            envoyerTexte();
          }
        }}
        className="block w-full resize-none bg-[#f4f2ee]/60 px-3 py-2 text-sm placeholder:text-texte-doux focus-visible:bg-white focus-visible:outline-none"
      />

      <div className="flex items-center gap-1 px-2 py-1.5">
        <button
          type="button"
          aria-label="Ajouter un emoji"
          aria-expanded={emojisOuverts}
          onClick={() => {
            setEmojisOuverts((o) => !o);
            setProjetsOuverts(false);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
        >
          <Smile className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Partager un projet"
          aria-expanded={projetsOuverts}
          onClick={() => {
            setProjetsOuverts((o) => !o);
            setEmojisOuverts(false);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
        >
          <FolderGit2 className="h-5 w-5" aria-hidden />
        </button>
        <div className="ml-auto flex items-center gap-1">
          <motion.button
            type="button"
            whileTap={{ scale: 1.3 }}
            aria-label="Envoyer un J'aime"
            onClick={() => onEnvoyer("👍", "like")}
            className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-violet-texte"
          >
            <ThumbsUp className="h-5 w-5" aria-hidden />
          </motion.button>
          <button
            type="button"
            onClick={envoyerTexte}
            disabled={!texte.trim()}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-full px-3 text-sm font-medium",
              texte.trim() ? "bg-violet text-white hover:bg-violet-texte" : "bg-fond text-texte-doux",
            )}
          >
            <Send className="h-3.5 w-3.5" aria-hidden />
            Envoyer
          </button>
        </div>
      </div>

      <AnimatePresence>
        {emojisOuverts && (
          <SelecteurEmoji
            onChoisir={(e) => insererEmoji(e)}
            onFermer={() => setEmojisOuverts(false)}
          />
        )}
        {projetsOuverts && (
          <ChoixProjet
            moiId={moiId}
            onChoisir={(p) => {
              onEnvoyer("", "post", p.id);
              setProjetsOuverts(false);
            }}
            onFermer={() => setProjetsOuverts(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Sélecteur d'emojis emoji-mart (licence MIT), en version « vanilla » :
 * le composant Picker est un élément web monté dans un conteneur, chargé
 * dynamiquement (rien n'est téléchargé tant qu'on n'ouvre pas le sélecteur).
 */
function SelecteurEmoji({ onChoisir, onFermer }: { onChoisir: (emoji: string) => void; onFermer: () => void }) {
  const conteneur = useRef<HTMLDivElement>(null);
  // Rappels gardés dans des refs : le sélecteur n'est créé qu'une fois.
  const rappel = useRef(onChoisir);
  const fermer = useRef(onFermer);
  useEffect(() => {
    rappel.current = onChoisir;
    fermer.current = onFermer;
  }, [onChoisir, onFermer]);

  useEffect(() => {
    let annule = false;
    let element: HTMLElement | null = null;
    (async () => {
      const [{ Picker }, { default: data }] = await Promise.all([import("emoji-mart"), import("@emoji-mart/data")]);
      if (annule || !conteneur.current) return;
      element = new Picker({
        data,
        locale: "fr",
        theme: "light",
        previewPosition: "none",
        skinTonePosition: "none",
        maxFrequentRows: 1,
        onEmojiSelect: (e: { native: string }) => rappel.current(e.native),
        onClickOutside: () => fermer.current(),
      }) as unknown as HTMLElement;
      conteneur.current.appendChild(element);
    })();
    return () => {
      annule = true;
      element?.remove();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="absolute bottom-full left-1 z-50 mb-1"
      onKeyDown={(e) => e.key === "Escape" && onFermer()}
    >
      <div ref={conteneur} />
    </motion.div>
  );
}

/** « Partager un projet » : mes projets et mes posts enregistrés. */
function ChoixProjet({
  moiId,
  onChoisir,
  onFermer,
}: {
  moiId: string;
  onChoisir: (p: ProjetPartageable) => void;
  onFermer: () => void;
}) {
  const [projets, setProjets] = useState<ProjetPartageable[] | null>(null);

  useEffect(() => {
    let annule = false;
    (async () => {
      const supabase = creerClientNavigateur();
      const [miens, enregistres] = await Promise.all([
        supabase.from("projets").select("id, titre").eq("auteur_id", moiId).order("created_at", { ascending: false }).limit(20),
        supabase
          .from("enregistrements")
          .select("projet:projets(id, titre)")
          .eq("profil_id", moiId)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);
      const liste: ProjetPartageable[] = [...((miens.data ?? []) as ProjetPartageable[])];
      for (const e of (enregistres.data ?? []) as unknown as { projet: ProjetPartageable | ProjetPartageable[] | null }[]) {
        const p = Array.isArray(e.projet) ? e.projet[0] : e.projet;
        if (p && !liste.some((x) => x.id === p.id)) liste.push(p);
      }
      if (!annule) setProjets(liste);
    })();
    return () => {
      annule = true;
    };
  }, [moiId]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="absolute bottom-full left-1 right-1 z-50 mb-1 max-h-64 overflow-y-auto rounded-[12px] border border-bordure bg-white py-1 shadow-lg"
      onKeyDown={(e) => e.key === "Escape" && onFermer()}
    >
      <p className="px-3 py-1.5 text-xs font-medium text-texte-doux">Partager un projet</p>
      {projets === null && <p className="px-3 py-2 text-sm text-texte-doux">Chargement…</p>}
      {projets?.length === 0 && (
        <p className="px-3 py-2 text-sm text-texte-doux">Publie ou enregistre un projet pour pouvoir le partager.</p>
      )}
      {projets?.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onChoisir(p)}
          className="block w-full truncate px-3 py-2 text-left text-sm hover:bg-fond"
        >
          {p.titre}
        </button>
      ))}
    </motion.div>
  );
}
