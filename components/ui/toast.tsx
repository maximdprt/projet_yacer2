"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, XCircle } from "lucide-react";

type Genre = "succes" | "erreur" | "info";
type Toast = { id: number; message: string; genre: Genre };

const ContexteToasts = createContext<(message: string, genre?: Genre) => void>(() => {});

/** Affiche un toast : const toast = useToast(); toast("Post publié"). */
export function useToast() {
  return useContext(ContexteToasts);
}

export function FournisseurToasts({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const afficher = useCallback((message: string, genre: Genre = "succes") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, genre }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ContexteToasts.Provider value={afficher}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-20 left-4 z-[60] flex flex-col gap-2 md:bottom-6">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto flex items-center gap-2 rounded-[16px] border border-bordure bg-white px-4 py-3 text-sm shadow-lg"
              role="status"
            >
              {t.genre === "succes" && <CheckCircle2 className="h-4 w-4 text-vert" aria-hidden />}
              {t.genre === "erreur" && <XCircle className="h-4 w-4 text-alerte" aria-hidden />}
              {t.genre === "info" && <Info className="h-4 w-4 text-violet" aria-hidden />}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ContexteToasts.Provider>
  );
}
