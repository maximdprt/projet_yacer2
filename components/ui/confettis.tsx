"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COULEURS = ["#534AB7", "#D85A30", "#1D9E75", "#C98A1B", "#D4537E"];

/**
 * Confettis discrets (première porte ouverte). Durée courte, puis disparition.
 * Rien ne s'affiche si l'utilisateur a demandé de réduire les animations.
 */
export function Confettis({ actif }: { actif: boolean }) {
  const reduit = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!actif || reduit) return;
    // Démarrage différé : évite un setState synchrone dans l'effet.
    const debut = setTimeout(() => setVisible(true), 0);
    const fin = setTimeout(() => setVisible(false), 1800);
    return () => {
      clearTimeout(debut);
      clearTimeout(fin);
    };
  }, [actif, reduit]);

  if (!visible) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const gauche = (i * 37) % 100;
        const decalage = ((i * 53) % 40) - 20;
        return (
          <motion.span
            key={i}
            className="absolute top-0 block h-2 w-1.5 rounded-sm"
            style={{ left: `${gauche}%`, backgroundColor: COULEURS[i % COULEURS.length] }}
            initial={{ y: -20, opacity: 1, rotate: 0 }}
            animate={{ y: "60vh", x: decalage * 4, opacity: 0, rotate: 360 }}
            transition={{ duration: 1.4 + (i % 5) * 0.08, ease: "easeOut", delay: (i % 7) * 0.03 }}
          />
        );
      })}
    </div>
  );
}
