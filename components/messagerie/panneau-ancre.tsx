"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronUp, SquarePen, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { usePresence, useEtatPresence } from "@/lib/realtime/presence";
import { FENETRE_NOUVEAU, fermerFenetre, ouvrirFenetre, useFenetres } from "@/lib/realtime/fenetres";
import type { FiltreConversations } from "@/lib/realtime/conversations";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { cn } from "@/lib/utils";
import type { LigneConversation, MonProfil } from "@/lib/types";
import { FenetreDiscussion } from "./fenetre-discussion";
import { ListeConversations } from "./liste-conversations";
import { Menu } from "./menu";

/**
 * Panneau « Messagerie » ancré en bas à droite, sur toutes les pages (ordinateur),
 * exactement comme LinkedIn (section 7.1 du cadrage). Il gère aussi les fenêtres
 * de discussion (3 au maximum) et les bulles d'avatar au-delà.
 * Monté aussi sur mobile (masqué) pour annoncer la présence en ligne.
 */
export function PanneauMessagerie({ moi }: { moi: MonProfil }) {
  usePresence(moi);
  const chemin = usePathname();
  const [deplie, setDeplie] = useState(false);
  const [filtre, setFiltre] = useState<FiltreConversations>("tous");
  const { fenetres, bulles } = useFenetres();
  const maPresence = useEtatPresence(moi.afficher_en_ligne ? moi.id : null);

  // Sur la page /messagerie, la vue complète remplace le panneau (comme LinkedIn).
  if (chemin.startsWith("/messagerie")) return null;

  return (
    <div className="pointer-events-none fixed bottom-0 right-4 z-40 hidden items-end gap-2 md:flex">
      {/* Bulles d'avatar : conversations au-delà des 3 fenêtres ouvertes. */}
      {bulles.length > 0 && (
        <div className="pointer-events-auto mb-2 flex flex-col gap-2">
          {bulles.map((id) => (
            <Bulle key={id} id={id} />
          ))}
        </div>
      )}

      {/* Fenêtres de discussion (la plus récente au plus près du panneau). */}
      <div className="pointer-events-auto flex flex-row-reverse items-end gap-2">
        <AnimatePresence>
          {fenetres.map((f) => (
            <FenetreDiscussion key={f.id} id={f.id} moi={moi} reduite={f.reduite} />
          ))}
        </AnimatePresence>
      </div>

      {/* Le panneau lui-même (~288 px). */}
      <section
        aria-label="Messagerie"
        className="pointer-events-auto flex w-[288px] flex-col overflow-hidden rounded-t-[12px] border border-b-0 border-bordure bg-white shadow-[0_0_12px_rgba(0,0,0,0.12)]"
      >
        <div
          className="flex h-12 shrink-0 cursor-pointer items-center gap-2 px-2"
          onClick={() => setDeplie((d) => !d)}
        >
          <Avatar prenom={moi.prenom} nom={moi.nom} githubPseudo={moi.github_pseudo} taille="sm" presence={maPresence} />
          <h2 className="flex-1 text-sm font-medium">Messagerie</h2>
          <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
            <Menu
              libelle="Options de la messagerie"
              position={deplie ? "bas" : "haut"}
              elements={[
                {
                  libelle: "Non lus",
                  action: () => {
                    setFiltre("non_lus");
                    setDeplie(true);
                  },
                },
                {
                  libelle: "Archivés",
                  action: () => {
                    setFiltre("archives");
                    setDeplie(true);
                  },
                },
                { libelle: "Réglages de la messagerie", href: "/reglages" },
              ]}
            />
            <button
              type="button"
              aria-label="Nouveau message"
              onClick={() => ouvrirFenetre(FENETRE_NOUVEAU)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
            >
              <SquarePen className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={deplie ? "Replier la messagerie" : "Déplier la messagerie"}
              aria-expanded={deplie}
              onClick={() => setDeplie((d) => !d)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
            >
              <ChevronUp className={cn("h-5 w-5 transition-transform", deplie && "rotate-180")} aria-hidden />
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {deplie && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: "min(70vh, 560px)" }}
              exit={{ height: 0 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-0 flex-col border-t border-bordure"
            >
              <ListeConversations
                moiId={moi.id}
                filtre={filtre}
                onFiltre={setFiltre}
                onOuvrir={(id) => ouvrirFenetre(id)}
                className="h-full"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

/** Bulle d'avatar d'une conversation repliée (clic : la rouvrir en fenêtre). */
function Bulle({ id }: { id: string }) {
  const [ligne, setLigne] = useState<LigneConversation | null>(null);
  useEffect(() => {
    let annule = false;
    void creerClientNavigateur()
      .from("conversations_liste")
      .select("*")
      .eq("conversation_id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (!annule) setLigne((data as LigneConversation | null) ?? null);
      });
    return () => {
      annule = true;
    };
  }, [id]);
  const presence = useEtatPresence(ligne?.interlocuteur_id);
  if (!ligne) return null;
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => ouvrirFenetre(id)}
        aria-label={`Ouvrir la conversation avec ${ligne.interlocuteur_prenom} ${ligne.interlocuteur_nom}`}
        className="rounded-full shadow-md"
      >
        <Avatar
          prenom={ligne.interlocuteur_prenom}
          nom={ligne.interlocuteur_nom}
          githubPseudo={ligne.interlocuteur_github}
          taille="md"
          presence={presence}
        />
      </button>
      {ligne.nb_non_lus > 0 && (
        <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-alerte px-1 text-center text-[11px] leading-[18px] text-white">
          {ligne.nb_non_lus}
        </span>
      )}
      <button
        type="button"
        aria-label="Fermer la bulle"
        onClick={() => fermerFenetre(id)}
        className="absolute -left-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full border border-bordure bg-white group-hover:flex"
      >
        <X className="h-3 w-3" aria-hidden />
      </button>
    </div>
  );
}
