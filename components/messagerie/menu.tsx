"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export type ElementMenu =
  | { libelle: string; action: () => void; danger?: boolean; href?: never }
  | { libelle: string; href: string; action?: never; danger?: boolean };

/**
 * Petit menu « … » de la messagerie : se ferme au clic extérieur et avec Échap.
 * `contenuSupplementaire` permet d'ajouter un élément riche (ex. formulaire Signaler).
 */
export function Menu({
  elements,
  libelle = "Plus d'options",
  className,
  position = "bas",
  contenuSupplementaire,
}: {
  elements: ElementMenu[];
  libelle?: string;
  className?: string;
  position?: "bas" | "haut";
  contenuSupplementaire?: React.ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOuvert(false);
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("mousedown", clic);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("mousedown", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={libelle}
        aria-expanded={ouvert}
        onClick={(e) => {
          e.stopPropagation();
          setOuvert((o) => !o);
        }}
        className="flex h-8 w-8 items-center justify-center rounded-full text-texte-doux hover:bg-fond hover:text-texte"
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden />
      </button>
      <AnimatePresence>
        {ouvert && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: position === "bas" ? -4 : 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            role="menu"
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "absolute right-0 z-50 w-60 rounded-[12px] border border-bordure bg-white py-1 text-sm shadow-lg",
              position === "bas" ? "top-9" : "bottom-9",
            )}
          >
            {elements.map((el) =>
              el.href ? (
                <a
                  key={el.libelle}
                  role="menuitem"
                  href={el.href}
                  className="block px-4 py-2 hover:bg-fond"
                  onClick={() => setOuvert(false)}
                >
                  {el.libelle}
                </a>
              ) : (
                <button
                  key={el.libelle}
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setOuvert(false);
                    el.action?.();
                  }}
                  className={cn("block w-full px-4 py-2 text-left hover:bg-fond", el.danger && "text-alerte")}
                >
                  {el.libelle}
                </button>
              ),
            )}
            {contenuSupplementaire && <div className="border-t border-bordure px-4 py-2">{contenuSupplementaire}</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
