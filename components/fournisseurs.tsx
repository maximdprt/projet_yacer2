"use client";
import { MotionConfig } from "framer-motion";
import { Toaster } from "@/components/ui/sonner";

/**
 * Fournisseurs côté client :
 * - Framer Motion coupe ses animations si prefers-reduced-motion est activé ;
 * - Toaster : petites notifications « toast » en haut de l'écran (sonner, fourni par shadcn/ui).
 */
export function Fournisseurs({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster position="top-center" />
    </MotionConfig>
  );
}
